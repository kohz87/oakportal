// @vitest-environment node
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { restoreWorkspaceTemplateFiles } from "@/server/migration-import/template-files/restore-workspace-template-files";
import { copyTemplateFiles } from "../../scripts/migration/migrate/modules/docs/copy-template-files";
import type { MigrationContext } from "../../scripts/migration/migrate/context/types";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { wordSample } from "../helpers/word-sample";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
holdFixtureLock();

const W = wordSample();
let t: Awaited<ReturnType<typeof makeScopeFixture>>;
let storage = "";
let before: string | undefined;
let release: () => Promise<void>;
beforeAll(async () => {
  release = await holdBackupLockMutex();
  before = process.env.STORAGE_PATH;
  storage = await mkdtemp(join(tmpdir(), "oak-agreement-files-"));
  process.env.STORAGE_PATH = storage;
  t = await makeScopeFixture("agreement-files");
}, 120_000);
afterAll(async () => {
  if (t) await deleteTestWorkspace(db, t.workspaceId);
  if (before === undefined) delete process.env.STORAGE_PATH;
  else process.env.STORAGE_PATH = before;
  await rm(storage, { recursive: true, force: true });
  await release();
});

// An agreement whose copy is the only record that names its Word file: the section has been written in Oakportal since, and no version of it is kept.
async function pinned(words: string) {
  const bytes = await W.file(W.text(words));
  const file = (await t.word(bytes)).oakDoc;
  const inner = await W.file(W.text(words + " inside"));
  const nested = (await t.word(inner)).oakDoc;
  const { scope } = await t.written("ZZ Now in Setup");
  const pin = { partialId: scope.id, version: 1, sha256: file.sha256, storageKey: file.storageKey, nested: [{ partialId: "zz", version: 1, sha256: nested.sha256, storageKey: nested.storageKey, nested: [] }] };
  const agreement = await t.agreement(scope.id, [t.pinnedStub(pin)]);
  const kept = new Map([[file.storageKey, bytes], [nested.storageKey, inner]]);
  return { agreement, kept, keys: [...kept.keys()], file };
}
const provider = () => getStorageProvider();
const here = (keys: string[]) => Promise.all(keys.map((key) => provider().exists(key)));
const letter = async (id: string) => renderLiveHtml((await t.open(id)).documents[0]!.live);

describe("the Word files only an agreement names (integration)", () => {
  it("go into a backup and come back with a restore, so the letter prints its agreed words", async () => {
    const one = await pinned("ZZ Agreed in Word");
    const backup = await createWorkspaceBackup(t.ctx, { name: "ZZ UX TEST", backupType: "MANUAL" });
    expect(backup).toMatchObject({ status: "COMPLETED", errorMessage: null });
    for (const key of one.keys) await provider().remove(key);
    await restoreWorkspaceBackup(t.ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect(await here(one.keys)).toEqual([true, true]);
    for (const [key, bytes] of one.kept) expect(Buffer.from(await provider().get(key)).equals(Buffer.from(bytes))).toBe(true);
    expect(await letter(one.agreement.id)).toContain("ZZ Agreed in Word");
  }, 120_000);

  it("are brought over by Restore Word files, also for a copy another wording took the place of", async () => {
    const one = await pinned("ZZ Came later");
    for (const key of one.keys) await provider().remove(key);
    const [item] = one.agreement.items;
    const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: item!.sowPartialId } });
    await takeCurrentScope(t.ctx, { agreementId: one.agreement.id, itemId: item!.id, seenVersion: version });
    await restoreWorkspaceTemplateFiles(t.workspaceId, { readFile: async (key) => one.kept.get(key) ?? null });
    expect(await here(one.keys)).toEqual([true, true]);
    // What the audit kept is the copy as it was: put back, the service prints what was agreed.
    const { before: kept } = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, resourceId: one.agreement.id, action: "SERVICE_AGREEMENT_SCOPE_CHANGED" } });
    const { partialVersion, partialContentSnapshot } = kept as { partialVersion: number; partialContentSnapshot: string };
    await db.serviceAgreementItem.update({ where: { id: item!.id }, data: { partialVersion, partialContentSnapshot } });
    expect(await letter(one.agreement.id)).toContain("ZZ Came later");
  }, 60_000);

  it("are copied by the import from Oakcloud's agreements", async () => {
    const one = await pinned("ZZ Imported");
    for (const key of one.keys) await provider().remove(key);
    const tables: Record<string, unknown[]> = { service_agreement_items: one.agreement.items.map((item) => ({ partial_content_snapshot: item.partialContentSnapshot })) };
    const ctx = { workspaceId: t.workspaceId, sourceTenantId: t.workspaceId, dryRun: false, files: { readFile: async (key: string) => one.kept.get(key) ?? null }, source: { readTable: async ({ table }: { table: string }) => tables[table] ?? [] } } as unknown as MigrationContext;
    expect(await copyTemplateFiles(ctx)).toEqual([]);
    expect(await here(one.keys)).toEqual([true, true]);
  });
});
