// @vitest-environment node
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { listReturnedScopes } from "@/server/agreements/list-returned-scopes";
import { listScopeProblems } from "@/server/agreements/list-scope-problems";
import { loadVariantSnapshot } from "@/server/agreements/load-variant-snapshot";
import { returnToAgreedScope } from "@/server/agreements/return-to-agreed-scope";
import { takeCurrentScope } from "@/server/agreements/take-current-scope";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { restorePartial } from "@/server/recycle-bin/restore-partial";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { readClearFacts } from "@/server/templates/clear/read-clear-facts";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { wordSample } from "../helpers/word-sample";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
import { planClearing } from "./helpers/plan-clearing";
holdFixtureLock();

const W = wordSample();
const SETTINGS = { use: "off", numbered: true, pageBreakBefore: true };
const doc = (...lines: string[]) => ({ type: "doc", content: lines.map((text) => ({ type: "paragraph", content: [{ type: "text", text }] })) });
const ALL: PermissionAction[] = ["READ", "CREATE", "UPDATE", "DELETE", "APPROVE"];
const OWNER = ["templates", "partials", "bin", "automations", "generation", "companies", "contacts", "vault", "catalog", "billing", "backup", "services"].flatMap((one) => ALL.map((action): [string, PermissionAction] => [one, action]));

// Where the recycle bin and "Remove all but…" meet the section library and the scopes of work that are Word files.
describe("a clearing beside the section library and Word scopes (integration)", () => {
  const made: string[] = [];
  let storage = "";
  let before: string | undefined;
  let release: () => Promise<void>;
  beforeAll(async () => {
    release = await holdBackupLockMutex();
    before = process.env.STORAGE_PATH;
    storage = await mkdtemp(join(tmpdir(), "oak-clearing-joins-"));
    process.env.STORAGE_PATH = storage;
  }, 120_000);
  afterAll(async () => {
    for (const id of made) await deleteTestWorkspace(db, id);
    if (before === undefined) delete process.env.STORAGE_PATH;
    else process.env.STORAGE_PATH = before;
    await rm(storage, { recursive: true, force: true });
    await release();
  });

  async function fixture(label: string) {
    const t = await makeScopeFixture(label);
    made.push(t.workspaceId);
    const owner: Ctx = { ...t.ctx, roleId: (await makeRole(t.workspaceId, OWNER)).id };
    const section = (name: string, contentJson: Prisma.InputJsonValue, more: object = {}) => db.templatePartial.create({ data: { workspaceId: t.workspaceId, name, displayName: "ZZ UX TEST " + name, category: "OTHER", content: "", contentJson, createdById: t.userId, ...more } });
    const template = (name: string, contentJson: Prisma.InputJsonValue, more: object = {}) => db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name: "ZZ UX TEST " + name, category: "LETTER", content: "", contentJson, placeholders: [], createdById: t.userId, ...more } });
    // An agreement whose copy is the notice that names a Word file with another section inside it; the scope was written anew in Setup since. here: whether the file can be read.
    const agreed = async (words: string, here = true) => {
      const inner = await section("zz-inner-" + words.toLowerCase(), doc("ZZ inside"));
      const bytes = await W.file(W.text("ZZ " + words));
      const { oakDoc: file } = await t.word(bytes, here);
      const { scope } = await t.written("ZZ Now in Setup");
      const nested = { partialId: inner.id, version: 1, sha256: file.sha256, storageKey: t.workspaceId + "/template-partials/" + inner.id + "/oakdoc/zz.docx", nested: [] };
      const agreement = await t.agreement(scope.id, [t.pinnedStub({ partialId: scope.id, version: 1, sha256: file.sha256, storageKey: file.storageKey, nested: [nested] })], 1, "EFFECTIVE");
      // The service has another scope by now: only the agreement holds these.
      await t.written("ZZ Another scope");
      const itemId = agreement.items[0]!.id;
      return { inner, scope, agreementId: agreement.id, itemId, ref: { agreementId: agreement.id, itemId }, putBack: () => Promise.all([file, nested].map((it) => getStorageProvider().put(it.storageKey, bytes))) };
    };
    const lockOf = async (id: string) => (await readClearFacts(owner)).sections.find((one) => one.id === id)?.lock;
    const live = async (id: string) => (await db.templatePartial.findUnique({ where: { id } })) !== null;
    const purge = () => purgeDeletedBefore(owner, new Date(Date.now() + 1000));
    const letter = async (id: string) => {
      const { documents, problems } = await t.open(id);
      return documents[0] ? renderLiveHtml(documents[0].live) : problems.map((one) => one.message).join(" ");
    };
    const refusal = (templateId: string) => startGenerationBatch(owner, { templateIds: [templateId], companyIds: [t.company.id], masterValues: {}, fillDefaults: true }).then(() => "made", (err: Error) => err.message);
    return { ...t, letterTemplateId: t.template.id, owner, section, template, agreed, lockOf, live, purge, letter, refusal };
  }

  it("a clearing locks, and the purge keeps, every section the Word copy of an agreement names", async () => {
    const t = await fixture("joins-copy");
    const one = await t.agreed("Copy");
    const loose = await t.section("zz-loose", doc("ZZ loose"));
    expect([await t.lockOf(one.scope.id), await t.lockOf(one.inner.id), await t.lockOf(loose.id)]).toEqual(["Scope in a service agreement", "Scope in a service agreement", null]);
    const go = await planClearing(t.owner);
    expect(go.sectionIds).toEqual([loose.id]);
    // By hand they may go to the bin; emptying it leaves them there.
    await moveToBin(t.owner, { sectionIds: [one.scope.id, one.inner.id, loose.id] });
    await t.purge();
    expect([await t.live(one.scope.id), await t.live(one.inner.id), await t.live(loose.id)]).toEqual([true, true, false]);
    expect(await t.letter(one.agreementId)).toContain("ZZ Copy");
  }, 60_000);

  it("an agreement that took Setup's wording keeps what it may go back to, and lets go of it once it cannot", async () => {
    const t = await fixture("joins-taken");
    const one = await t.agreed("Taken", false);
    const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: one.scope.id } });
    await takeCurrentScope(t.ctx, { ...one.ref, seenVersion: version });
    // Only the audit names the Word file and the section inside it now.
    expect((await db.serviceAgreementItem.findUniqueOrThrow({ where: { id: one.itemId } })).partialContentSnapshot).not.toContain("oakdoc");
    expect([await t.lockOf(one.scope.id), await t.lockOf(one.inner.id)]).toEqual(["Scope in a service agreement", "Scope in a service agreement"]);
    await moveToBin(t.owner, { sectionIds: [one.scope.id, one.inner.id] });
    await t.purge();
    expect([await t.live(one.scope.id), await t.live(one.inner.id)]).toEqual([true, true]);
    await one.putBack();
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toHaveLength(1);
    await returnToAgreedScope(t.ctx, one.ref);
    expect(await t.letter(one.agreementId)).toContain("ZZ Taken");

    const other = await t.agreed("Ended", false);
    await takeCurrentScope(t.ctx, { ...other.ref, seenVersion: version });
    await db.serviceAgreement.update({ where: { id: other.agreementId }, data: { status: "CANCELLED" } });
    await moveToBin(t.owner, { sectionIds: [other.inner.id] });
    await t.purge();
    // Nobody goes back on a cancelled agreement. Its own scope stays all the same.
    expect([await t.live(other.scope.id), await t.live(other.inner.id)]).toEqual([true, false]);
  }, 60_000);

  it("a scope converted from Word stays locked, keeps its Word version through the bin, and prints as it was agreed", async () => {
    const t = await fixture("joins-converted");
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: await t.word(await W.file(W.text("ZZ Agreed in Word"))) });
    const agreement = await t.agreement(scope.id, [t.RECORD_STUB]);
    await convertWordSection(t.owner, { sectionId: scope.id, seenVersion: 1 });
    await t.written("ZZ Another scope");
    expect(await t.lockOf(scope.id)).toBe("Scope in a service agreement");
    await moveToBin(t.owner, { sectionIds: [scope.id] });
    await t.purge();
    expect(await db.templatePartialVersion.count({ where: { partialId: scope.id } })).toBe(2);
    expect(await t.letter(agreement.id)).toContain("ZZ Agreed in Word");
  }, 60_000);

  it("clearing and Undo give back a section's heading, settings, draft and versions, and a Word one its file", async () => {
    const t = await fixture("joins-undo");
    const inner = await t.section("zz-bank", doc("ZZ that the bank be told"), { category: "RESOLUTION", header: "ZZ BANK", settings: SETTINGS });
    await db.templatePartialDraft.create({ data: { workspaceId: t.workspaceId, partialId: inner.id, name: inner.name, displayName: "ZZ Draft", category: "RESOLUTION", header: "ZZ DRAFT", settings: { use: "required" }, contentJson: doc("ZZ draft"), savedById: t.userId } as never });
    const word = await t.section("zz-word", await t.word(await W.file(W.text("ZZ Word words"))), { header: "ZZ WORD", settings: SETTINGS });
    await t.template("Notice", doc("Dear {{company.name}},", "{{> zz-bank}}"));
    const where = { where: { workspaceId: t.workspaceId }, orderBy: { id: "asc" as const } };
    const rows = async () => [await db.documentTemplate.findMany(where), await db.templatePartial.findMany(where), await db.templatePartialVersion.findMany(where), await db.templatePartialDraft.findMany({ where: { workspaceId: t.workspaceId } })];
    const first = await rows();
    const go = await planClearing(t.owner);
    expect(go.sectionIds).toEqual(expect.arrayContaining([inner.id, word.id]));
    const { groupId } = await clearTemplates(t.owner, { go, word: "REMOVE" });
    expect(await rows()).not.toEqual(first);
    await undoBinGroup(t.owner, { groupId });
    expect(await rows()).toEqual(first);
    await convertWordSection(t.owner, { sectionId: word.id, seenVersion: 1 });
    expect(await db.templatePartial.findUniqueOrThrow({ where: { id: word.id } })).toMatchObject({ header: "ZZ WORD", settings: SETTINGS, version: 2 });
  }, 60_000);

  it("a backup holds the bin, the settings and the way back of an agreement: restored, all three still work", async () => {
    const t = await fixture("joins-backup");
    const one = await t.agreed("Backed", false);
    const { version } = await db.templatePartial.findUniqueOrThrow({ where: { id: one.scope.id } });
    await takeCurrentScope(t.ctx, { ...one.ref, seenVersion: version });
    // The file came over since; only the audit names it.
    await one.putBack();
    const kept = await t.section("zz-kept", doc("ZZ kept"), { header: "ZZ KEPT", settings: SETTINGS });
    const letter = await t.template("Letter to clear", doc("{{> zz-kept}}"));
    const first = [await db.templatePartial.findUniqueOrThrow({ where: { id: kept.id } }), await db.documentTemplate.findUniqueOrThrow({ where: { id: letter.id } })];
    const { groupId } = await clearTemplates(t.owner, { go: await planClearing(t.owner), word: "REMOVE" });
    const backup = await createWorkspaceBackup(t.owner, { name: "ZZ UX TEST", backupType: "MANUAL" });
    expect(backup).toMatchObject({ status: "COMPLETED", errorMessage: null });
    await t.purge();
    expect(await t.live(kept.id)).toBe(false);
    await rm(join(storage, t.workspaceId, "template-partials"), { recursive: true, force: true });
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toEqual([]);

    await restoreWorkspaceBackup(t.owner, { backupId: backup.id, confirm: "RESTORE" });
    await undoBinGroup(t.owner, { groupId });
    expect([await db.templatePartial.findUniqueOrThrow({ where: { id: kept.id } }), await db.documentTemplate.findUniqueOrThrow({ where: { id: letter.id } })]).toEqual(first);
    expect(await listReturnedScopes(t.ctx, one.agreementId)).toHaveLength(1);
    await returnToAgreedScope(t.ctx, one.ref);
    expect(await t.letter(one.agreementId)).toContain("ZZ Backed");
  }, 120_000);

  it("says of a section that is missing and of a scope that cannot be printed what is true of each, and where to put it right", async () => {
    const t = await fixture("joins-refusals");
    // The agreed wording is lost, and Setup's own is in the bin: the page sends nobody to a section that is not there.
    const one = await t.agreed("Lost", false);
    expect(await listScopeProblems(t.ctx, one.agreementId)).toMatchObject([{ inBin: false, mayTake: true, offer: { version: 1 } }]);
    await moveToBin(t.owner, { sectionIds: [one.scope.id] });
    expect(await listScopeProblems(t.ctx, one.agreementId)).toMatchObject([{ inBin: true, mayTake: true, offer: null }]);
    // A letter with both: each is named for its own reason, in one answer.
    const missing = await t.section("zz-missing", doc("ZZ missing"));
    const printsBoth = { type: "doc", content: [...doc("{{> zz-missing}}").content, { type: "oakAgreement", attrs: { prints: { part: "services", newPage: false, align: null } } }] };
    await db.documentTemplate.update({ where: { id: t.letterTemplateId }, data: { contentJson: printsBoth } });
    await db.templatePartial.update({ where: { id: missing.id }, data: { deletedAt: new Date() } });
    const { problems } = await t.open(one.agreementId);
    const said = problems.map((problem) => problem.message).join(" | ");
    expect(said).toContain("its section “ZZ UX TEST zz-missing” is in the recycle bin");
    expect(said).not.toContain("ZZ UX TEST zz-missing can't be printed");
    await restorePartial(t.owner, { id: missing.id });
    expect(await t.letter(one.agreementId)).toContain("The scope of work for ZZ Service 1 can't be printed. Its Word file has not been brought over from Oakcloud.");
    await restorePartial(t.owner, { id: one.scope.id });
    expect(await listScopeProblems(t.ctx, one.agreementId)).toMatchObject([{ inBin: false, offer: { version: 1 } }]);

    // A section that is still a Word file is there: it is converted, not restored.
    await t.section("zz-word", await t.word(await W.file(W.text("ZZ"))));
    const letter = await t.template("Prints a Word section", doc("{{> zz-word}}"));
    expect(await t.refusal(letter.id)).toBe("ZZ UX TEST Prints a Word section cannot be made: its section “ZZ UX TEST zz-word” is still a Word file. Convert it in Setup › Templates › Sections, or write it again there.");

    // A service whose scope went to the bin before that was refused.
    const { scope } = await t.written("ZZ Binned");
    await db.templatePartial.update({ where: { id: scope.id }, data: { deletedAt: new Date() } });
    await expect(loadVariantSnapshot(t.ctx, t.variant.id)).rejects.toThrow("is in the recycle bin. Restore it there, or choose another service.");
  }, 60_000);

  it("a Word template comes back without a word about a section pinned in its file that this person may not restore", async () => {
    const t = await fixture("joins-pinned");
    const pinned = await t.section("zz-pinned", doc("ZZ"));
    const file = await t.word(await W.file(W.text("ZZ")));
    const template = await t.template("Word letter", { ...file, oakDocPartials: [{ partialId: pinned.id, version: 1, sha256: file.oakDoc.sha256, storageKey: file.oakDoc.storageKey, nested: [] }] });
    const both = { templateIds: [template.id], sectionIds: [pinned.id] };
    await moveToBin(t.owner, both);
    const role = await makeRole(t.workspaceId, [["templates", "UPDATE"]]);
    expect(await restoreTemplate({ ...t.owner, roleId: role.id }, { id: template.id })).toEqual({ id: template.id, sections: [], missing: [] });
    await moveToBin(t.owner, { templateIds: [template.id] });
    expect(await restoreTemplate(t.owner, { id: template.id })).toEqual({ id: template.id, sections: ["ZZ UX TEST zz-pinned"], missing: [] });
  });
});
