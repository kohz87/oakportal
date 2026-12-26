import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { MANIFEST_ENTRY, BACKUP_MIME_TYPE } from "@/lib/backup/backup-format";
import { gunzipBytes } from "../helpers/old-backup/gunzip-bytes";
import { gzipBytes } from "../helpers/old-backup/gzip-bytes";
import { buildTarArchive } from "../helpers/old-backup/build-tar-archive";
import { readTarEntries } from "../helpers/old-backup/read-tar-entries";
import type { Ctx } from "@/lib/ctx/types";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { getScopedDb } from "@/lib/db/scoped";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { storeFile } from "@/lib/storage/store-file";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { previewWorkspaceRestore } from "@/server/backups/preview-workspace-restore";
import { readAppliedMigrations } from "@/server/backups/read-applied-migrations";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { wordSample } from "../helpers/word-sample";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
holdFixtureLock();

const TIMEOUT = 120_000;
const FULL = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]] as const;
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);
const bytesOf = (value: string) => new TextEncoder().encode(value);

let db: PrismaClient;
let storageDir: string;
let releaseMutex: () => Promise<void>;
const created: string[] = [];

interface Fixture {
  workspaceId: string;
  ctx: Ctx;
  userId: string;
  companyId: string;
}

async function seed(label: string): Promise<Fixture> {
  const base = await createTestWorkspace(db, label);
  created.push(base.workspaceId);
  const user = await makeUser({ name: "Mei Ling Tan" });
  const role = await makeRole(base.workspaceId, FULL as unknown as [string, "READ"][]);
  await makeMembership(user.id, base.workspaceId, role.id);
  const company = await db.company.create({
    data: { workspaceId: base.workspaceId, uen: "201912345K", name: "Kopi Lane Holdings", formerName: "Kopi Lane Trading", documentCount: 7 },
  });
  return { workspaceId: base.workspaceId, ctx: personCtx(user.id, base.workspaceId, role.id), userId: user.id, companyId: company.id };
}

async function earlierMigration(): Promise<string> {
  const names = (await db.$queryRaw<{ migration_name: string }[]>`SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`)
    .map((row) => row.migration_name)
    .sort();
  return names[names.length - 2]!;
}

type Change = { addModel?: string; migration: string | null; dropKeys?: Record<string, string[]>; addKey?: [string, string]; hideModel?: string };

// Takes a real backup and rewrites it the way an older version would have made it: an earlier migration in the manifest, some
// columns missing from the rows, a column that has since been removed, and (hideModel) a model that did not exist yet.
async function olderBackup(fx: Fixture, name: string, change: Change): Promise<string> {
  const backup = await createWorkspaceBackup(fx.ctx, {});
  const stored = await db.workspaceBackup.findUniqueOrThrow({ where: { id: backup.id } });
  const file = await db.storedFile.findUniqueOrThrow({ where: { id: stored.storedFileId! } });
  const tar = gunzipBytes(await getStorageProvider().get(file.storageKey));
  const entries = readTarEntries(tar).flatMap((entry) => {
    if (entry.name === MANIFEST_ENTRY) {
      const manifest = JSON.parse(text(entry.bytes));
      manifest.schemaMigration = change.migration;
      if (change.hideModel) delete manifest.models[change.hideModel];
      if (change.addModel) manifest.models[change.addModel] = 0;
      return [{ ...entry, bytes: bytesOf(JSON.stringify(manifest)) }];
    }
    const model = entry.name.replace(/^data\//, "").replace(/\.ndjson$/, "");
    if (change.hideModel === model) return [];
    const drop = change.dropKeys?.[model];
    if (!drop && !(change.addKey && change.addKey[0] === model)) return [entry];
    const lines = text(entry.bytes).split("\n").filter(Boolean).map((line) => {
      const row = JSON.parse(line);
      for (const key of drop ?? []) delete row[key];
      if (change.addKey) row[change.addKey[1]] = "gone";
      return JSON.stringify(row);
    });
    return [{ ...entry, bytes: bytesOf(lines.join("\n") + "\n") }];
  });
  const stored2 = await storeFile(fx.ctx, { name: name + ".tar.gz", mimeType: BACKUP_MIME_TYPE, bytes: gzipBytes(buildTarArchive(entries)) });
  const row = await getScopedDb(fx.ctx).workspaceBackup.create({
    data: { workspaceId: fx.workspaceId, name, backupType: "MANUAL", status: "COMPLETED", storedFileId: stored2.id, createdById: fx.userId, completedAt: new Date() },
    select: { id: true },
  });
  return row.id;
}

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-restore-older-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
}, TIMEOUT);

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "backup-password:" } } });
});

describe("restoring a backup from an earlier version", () => {
  it("upgrades the rows: defaults and empty for new columns, drops removed ones, clears models that did not exist", async () => {
    const fx = await seed("older-ok");
    await db.savedConversation.create({ data: { workspaceId: fx.workspaceId, ownerId: fx.userId, title: "Draft chat", messages: [] } });
    const migration = await earlierMigration();
    const id = await olderBackup(fx, "Older backup", {
      migration,
      dropKeys: { Company: ["formerName", "documentCount"] },
      addKey: ["Company", "retiredColumn"],
      hideModel: "SavedConversation",
    });
    await db.company.update({ where: { id: fx.companyId }, data: { name: "Changed Name Pte Ltd", formerName: "Something", documentCount: 3 } });
    const preview = await previewWorkspaceRestore(fx.ctx, { backupId: id });
    expect(preview.cleared).toEqual([{ model: "SavedConversation", current: 1 }]);
    expect(preview.schemaMigration.relation).toBe("older");
    expect(preview.schemaMigration.message).toBe("Made on an earlier version (migration " + migration + "); it will be upgraded while restoring");
    expect(preview.models.find((m) => m.model === "Company")).toMatchObject({ inBackup: 1, current: 1 });
    const report = await restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" });
    const company = await db.company.findUniqueOrThrow({ where: { id: fx.companyId } });
    expect(company.name).toBe("Kopi Lane Holdings");
    expect(company.formerName).toBeNull();
    expect(company.documentCount).toBe(0);
    const notices = report.notices.join(" ");
    expect(notices).toContain("Company.formerName");
    expect(notices).toContain("Company.documentCount");
    expect(notices).toContain("Company.retiredColumn");
    expect(notices).toContain("SavedConversation (1)");
    expect(await db.savedConversation.count({ where: { workspaceId: fx.workspaceId } })).toBe(0);
  }, TIMEOUT);

  it("carries the wording kept with a form response, and restores a backup made before it was kept", async () => {
    const fx = await seed("older-wording");
    const base = { workspaceId: fx.workspaceId };
    const slug = "zz-restore-" + Date.now().toString(36);
    const form = await db.form.create({ data: { ...base, title: "ZZ UX TEST form", slug, publicId: slug, settings: {} } });
    const askedQuestions = { v: 1, questions: [{ key: "pep", type: "SHORT_TEXT", label: "Are you a PEP?" }] };
    const kept = await db.formSubmission.create({ data: { ...base, formId: form.id, answers: { pep: "No" }, askedQuestions } });
    const stored = () => db.formSubmission.findUniqueOrThrow({ where: { id: kept.id } });
    const migration = (await readAppliedMigrations(fx.ctx)).map((entry) => (typeof entry === "string" ? entry : (entry as { name: string }).name)).sort().at(-1)!;

    const now = await olderBackup(fx, "Now", { migration });
    await db.formSubmission.update({ where: { id: kept.id }, data: { askedQuestions: { v: 1, questions: [] } } });
    await restoreWorkspaceBackup(fx.ctx, { backupId: now, confirm: "RESTORE" });
    expect((await stored()).askedQuestions).toEqual(askedQuestions);

    const before = await olderBackup(fx, "Before", { migration: await earlierMigration(), dropKeys: { FormSubmission: ["askedQuestions"] } });
    await restoreWorkspaceBackup(fx.ctx, { backupId: before, confirm: "RESTORE" });
    expect(await stored()).toMatchObject({ answers: { pep: "No" }, askedQuestions: null });
  }, TIMEOUT);

  it("carries a section's start settings, and restores a backup made before there were any so that it prints the same", async () => {
    const fx = await seed("older-sections");
    const base = { workspaceId: fx.workspaceId };
    const contentJson = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "ZZ UX TEST wording" }] }] };
    const wording = { name: "zz_note", content: "<p>ZZ UX TEST wording</p>", contentJson };
    const { id } = await db.templatePartial.create({ data: { ...base, ...wording, createdById: fx.userId, category: "RESOLUTION", settings: { use: "off" } } });
    await db.templatePartialVersion.create({ data: { ...base, ...wording, partialId: id, version: 1, category: "RESOLUTION", reason: "created", settings: { use: "off" } } });
    await db.templatePartialDraft.create({ data: { ...base, partialId: id, savedById: fx.userId, name: "zz_note", contentJson, header: "", settings: { use: "required" } } });
    const template = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{> zz_note}}" }] }] };
    const stored = async () => {
      const [section, version, draft] = await Promise.all([db.templatePartial.findUniqueOrThrow({ where: { id } }), db.templatePartialVersion.findFirstOrThrow({ where: { partialId: id } }), db.templatePartialDraft.findFirstOrThrow({ where: { partialId: id } })]);
      return { settings: [section.settings, version.settings, draft.settings, draft.header], print: renderTemplateHtml({ contentJson: template, data: { today: "26 Dec 2026" }, partials: [section] }) };
    };
    const first = await stored();
    const migration = (await readAppliedMigrations(fx.ctx)).sort().at(-1)!;
    const now = await olderBackup(fx, "Now", { migration });
    await db.templatePartial.update({ where: { id }, data: { settings: { use: "on" } } });
    await restoreWorkspaceBackup(fx.ctx, { backupId: now, confirm: "RESTORE" });
    expect(await stored()).toEqual(first);

    const dropKeys = { TemplatePartial: ["settings"], TemplatePartialVersion: ["settings"], TemplatePartialDraft: ["settings", "header"] };
    const before = await olderBackup(fx, "Before", { migration: "20261225110000_stored_file_hash_index", dropKeys });
    const { notices } = await restoreWorkspaceBackup(fx.ctx, { backupId: before, confirm: "RESTORE" });
    expect(notices.join(" ")).toContain("TemplateSection.settings");
    expect(notices.join(" ")).not.toMatch(/partial/i);
    expect(await stored()).toEqual({ settings: [null, null, null, null], print: first.print });
    expect(first.print).toContain("ZZ UX TEST wording");
  }, TIMEOUT);

  it("restores a backup from before section settings that holds Word sections: the converted one, its Word version and an agreement's notice print as they did", async () => {
    const t = await makeScopeFixture("older-word");
    created.push(t.workspaceId);
    const W = wordSample();
    const word = await t.word(await W.file(W.text("ZZ UX TEST agreed in Word")));
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: word });
    const agreement = await t.agreement(scope.id, [t.RECORD_STUB]);
    await convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 });
    const stored = async () => {
      const section = await db.templatePartial.findUniqueOrThrow({ where: { id: scope.id } });
      const versions = await db.templatePartialVersion.findMany({ where: { partialId: scope.id }, orderBy: { version: "asc" } });
      return { section: [section.version, section.content, section.settings], versions: versions.map((one) => [one.version, one.reason, one.contentJson, one.settings]), letter: renderLiveHtml((await t.open(agreement.id)).documents[0]!.live) };
    };
    const first = await stored();
    expect(first.letter).toContain("ZZ UX TEST agreed in Word");
    const dropKeys = { TemplatePartial: ["settings"], TemplatePartialVersion: ["settings"], TemplatePartialDraft: ["settings", "header"] };
    const id = await olderBackup({ ...t, companyId: t.company.id }, "Before", { migration: "20261225110000_stored_file_hash_index", dropKeys });
    await getStorageProvider().remove(word.oakDoc.storageKey);
    await db.templatePartial.update({ where: { id: scope.id }, data: { content: "<p>ZZ changed</p>", settings: { use: "off" } } });
    await restoreWorkspaceBackup(t.ctx, { backupId: id, confirm: "RESTORE" });
    expect(await stored()).toEqual(first);
  }, TIMEOUT);

  it("refuses when a required column has no value in the backup, and changes nothing", async () => {
    const fx = await seed("older-required");
    const id = await olderBackup(fx, "No name", { migration: await earlierMigration(), dropKeys: { Company: ["name"] } });
    await db.company.update({ where: { id: fx.companyId }, data: { name: "Changed Name Pte Ltd" } });
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/Company\.name/);
    expect((await db.company.findUniqueOrThrow({ where: { id: fx.companyId } })).name).toBe("Changed Name Pte Ltd");
    expect((await db.workspace.findUniqueOrThrow({ where: { id: fx.workspaceId } })).restoringSince).toBeNull();
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
  }, TIMEOUT);

  it("an unknown record type in the backup is refused before the safety backup", async () => {
    const fx = await seed("older-unknown-model");
    const id = await olderBackup(fx, "Odd", { migration: await earlierMigration(), addModel: "FutureThing" });
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/does not know: FutureThing/);
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
  }, TIMEOUT);

  it("keeps a revoked token revoked when the backup has no revokedAt column", async () => {
    const fx = await seed("older-revoked");
    const token = await db.agentToken.create({
      data: { workspaceId: fx.workspaceId, name: "Harbourline bot", tokenHash: "hash-" + fx.workspaceId, tokenPrefix: "ok_test", createdById: fx.userId },
    });
    const id = await olderBackup(fx, "No revokedAt", { migration: await earlierMigration(), dropKeys: { AgentToken: ["revokedAt"] } });
    await db.agentToken.update({ where: { id: token.id }, data: { revokedAt: new Date() } });
    await restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" });
    expect((await db.agentToken.findUniqueOrThrow({ where: { id: token.id } })).revokedAt).not.toBeNull();
  }, TIMEOUT);

  it("refuses a backup from before a migration that is not safe to cross, naming it, and the preview says so", async () => {
    const fx = await seed("older-gap");
    const id = await olderBackup(fx, "Too old", { migration: "20261128140000_backup_lock_kdf" });
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: id, confirm: "RESTORE" })).rejects.toThrow(/20261128150000_oakcloud_import/);
    expect(await db.workspaceBackup.count({ where: { workspaceId: fx.workspaceId, name: { startsWith: "Before restore" } } })).toBe(0);
    const preview = await previewWorkspaceRestore(fx.ctx, { backupId: id });
    expect(preview.schemaMigration.relation).toBe("gap");
    expect(preview.schemaMigration.message).toContain("20261128150000_oakcloud_import");
  }, TIMEOUT);

  it("refuses a newer or unknown migration, and the preview says so", async () => {
    const fx = await seed("older-newer");
    const applied = await readAppliedMigrations(fx.ctx);
    expect(applied.length).toBeGreaterThan(1);
    const newer = await olderBackup(fx, "Newer", { migration: "29991231000000_future" });
    const unknown = await olderBackup(fx, "Unknown", { migration: "20200101000000_never_applied" });
    const none = await olderBackup(fx, "None", { migration: null });
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: newer, confirm: "RESTORE" })).rejects.toThrow(/newer version/);
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: unknown, confirm: "RESTORE" })).rejects.toThrow(/unrecognised version/);
    await expect(restoreWorkspaceBackup(fx.ctx, { backupId: none, confirm: "RESTORE" })).rejects.toThrow(/unrecognised version/);
    expect((await previewWorkspaceRestore(fx.ctx, { backupId: newer })).schemaMigration).toMatchObject({ relation: "newer", message: expect.stringContaining("cannot be restored here") });
    expect((await previewWorkspaceRestore(fx.ctx, { backupId: unknown })).schemaMigration.relation).toBe("unknown");
  }, TIMEOUT);
});
