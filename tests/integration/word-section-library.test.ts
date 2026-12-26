// @vitest-environment node
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { renderLiveHtml } from "@/lib/live-doc/render-live-html";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { partialChanges } from "@/lib/templates/versions/partial-changes";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { updateServiceVariant } from "@/server/catalog/update-service-variant";
import { findScopeLineWarnings } from "@/server/esigning/anchors/find-scope-line-warnings";
import { listSectionUsers } from "@/server/templates/library/list-section-users";
import { updatePartial } from "@/server/templates/update-partial";
import { getPartialVersion } from "@/server/templates/versions/get-partial-version";
import { partialRestoreProblem } from "@/server/templates/versions/partial-restore-problem";
import { restorePartialVersion } from "@/server/templates/versions/restore-partial-version";
import { convertWordSection } from "@/server/templates/word-section/convert-word-section";
import { readVersionWording } from "@/server/templates/word-section/read-version-wording";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { wordSample } from "../helpers/word-sample";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRole } from "./helpers/make-role";
import { makeScopeFixture } from "./helpers/make-scope-fixture";
holdFixtureLock();

const W = wordSample();
const SETTINGS = { use: "off", pageBreakBefore: true };
const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const doc = (...content: object[]) => ({ type: "doc", content });
const signature = { type: "oakSignature", attrs: { role: "Director", fields: ["signature", "name", "date"] } };

// Where the section library and the sections that are still Word files meet.
describe("a Word section in the section library (integration)", () => {
  const made: string[] = [];
  let t: Awaited<ReturnType<typeof makeScopeFixture>>;
  let storage = "";
  let before: string | undefined;
  let release: () => Promise<void>;
  beforeAll(async () => {
    release = await holdBackupLockMutex();
    before = process.env.STORAGE_PATH;
    storage = await mkdtemp(join(tmpdir(), "oak-word-library-"));
    process.env.STORAGE_PATH = storage;
    t = await makeScopeFixture("word-library");
    made.push(t.workspaceId);
  }, 120_000);
  afterAll(async () => {
    for (const id of made) await deleteTestWorkspace(db, id);
    if (before === undefined) delete process.env.STORAGE_PATH;
    else process.env.STORAGE_PATH = before;
    await rm(storage, { recursive: true, force: true });
    await release();
  });
  const row = (id: string) => db.templatePartial.findUniqueOrThrow({ where: { id } });
  const section = (name: string, contentJson: Prisma.InputJsonValue | undefined, more: object = {}) =>
    db.templatePartial.create({ data: { workspaceId: t.workspaceId, name, displayName: "ZZ UX TEST " + name, category: "OTHER", content: t.RECORD_STUB, contentJson, createdById: t.userId, ...more } });
  const word = async (body: string) => t.word(await W.file(body));
  const letter = async (agreementId: string) => renderLiveHtml((await t.open(agreementId)).documents[0]!.live);

  it("Convert keeps its name, kind, heading and start settings, also in its history, and going back does too", async () => {
    const { id } = await section("zz-kept", await word(W.text("ZZ that the bank be told")), { category: "RESOLUTION", header: "ZZ BANK", description: "ZZ about", settings: SETTINGS });
    const kept = { name: "zz-kept", displayName: "ZZ UX TEST zz-kept", category: "RESOLUTION", header: "ZZ BANK", description: "ZZ about", settings: SETTINGS };
    await convertWordSection(t.ctx, { sectionId: id, seenVersion: 1 });
    expect(await row(id)).toMatchObject({ ...kept, version: 2, content: expect.stringContaining("ZZ that the bank be told") });
    const [first, second] = [await getPartialVersion(t.ctx, id, 1), await getPartialVersion(t.ctx, id, 2)];
    expect([first, second]).toMatchObject([kept, { ...kept, reason: "converted" }]);
    // Nothing but the way it is kept changed: the history shows neither another setting nor other words.
    expect(partialChanges(first, second)).toEqual([]);
    expect(await readVersionWording(first)).toBe(second.content);

    await updatePartial(t.ctx, id, { name: "zz-kept", displayName: "ZZ New", category: "RESOLUTION", header: "ZZ OTHER", settings: { ...SETTINGS, use: "on" }, contentJson: doc(para("ZZ new")) });
    await restorePartialVersion(t.ctx, { partialId: id, version: 1 });
    expect(await row(id)).toMatchObject({ ...kept, version: 4, contentJson: { oakDoc: {} } });
  });

  it("a scope of work from a Word file never gets a place to sign, by its kind or by its service, before and after it is converted", async () => {
    const signed = await word(W.text("ZZ Work") + W.control("oakdoc.signature.client", W.text("ZZ Sign")));
    const byKind = await section("zz-kind", signed, { category: "AGREEMENT" });
    const byService = await section("zz-service", signed);
    await updateServiceVariant(t.ctx, { variantId: t.variant.id, sowPartialId: byService.id });
    for (const one of [byKind, byService]) {
      await expect(convertWordSection(t.ctx, { sectionId: one.id, seenVersion: 1 })).rejects.toThrow("a place to sign");
      expect(await row(one.id)).toEqual(one);
    }
    // A service may take one that is still a Word file; once converted, the library's rule holds for it.
    const good = await section("zz-good", await word(W.text("ZZ Work")));
    await updateServiceVariant(t.ctx, { variantId: t.variant.id, sowPartialId: good.id });
    await convertWordSection(t.ctx, { sectionId: good.id, seenVersion: 1 });
    await expect(updatePartial(t.ctx, good.id, { name: good.name, displayName: good.displayName, category: "OTHER", contentJson: doc(para("ZZ Work"), signature) })).rejects.toThrow("can't hold a signature block");
  });

  it("is found where it is used, the same before and after, with services named only to somebody who may see them", async () => {
    const { id } = await section("zz-used", await word(W.text("ZZ Used")));
    await updateServiceVariant(t.ctx, { variantId: t.variant.id, sowPartialId: id });
    const template = (name: string, more: object) => db.documentTemplate.create({ data: { workspaceId: t.workspaceId, name, category: "LETTER", createdById: t.userId, placeholders: [], content: "", ...more } });
    await template("ZZ by name", { contentJson: doc(para("{{> zz-used}}")) });
    await template("ZZ as HTML", { content: "<p>{{&gt; zz-used}}</p>" });
    const role = await makeRole(t.workspaceId, [["partials", "READ"]]);
    const users = async () => [(await listSectionUsers(t.ctx)).get(id), (await listSectionUsers({ ...t.ctx, roleId: role.id })).get(id)];
    const [all, some] = await users();
    expect(all).toMatchObject({ count: 2, templates: [{ name: "ZZ as HTML" }, { name: "ZZ by name" }], serviceCount: 1, services: [t.variant.name] });
    expect(some).toEqual({ count: 2, templates: [], serviceCount: 1, services: [] });
    await convertWordSection(t.ctx, { sectionId: id, seenVersion: 1 });
    expect(await users()).toEqual([all, some]);
  });

  it("one kept only as HTML has its words in its history beside the text that took their place", async () => {
    const { id } = await section("zz-html", undefined, { content: "<p>ZZ imported words</p>", header: "ZZ HEAD", settings: SETTINGS });
    await updatePartial(t.ctx, id, { name: "zz-html", displayName: "ZZ", category: "OTHER", contentJson: doc(para("ZZ imported words")) });
    expect(await row(id)).toMatchObject({ version: 2, header: "ZZ HEAD", settings: SETTINGS });
    const [first, second] = [await getPartialVersion(t.ctx, id, 1), await getPartialVersion(t.ctx, id, 2)];
    expect(await Promise.all([first, second].map(readVersionWording))).toEqual(["<p>ZZ imported words</p>", expect.stringContaining("ZZ imported words")]);
    expect(await partialRestoreProblem(first)).toContain("only older text");
  });

  it("names a line to sign in a scope of work whose words come from the Word file, on the agreement and before it is sent", async () => {
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: await word(W.text("ZZ Agreed and signed: ____________")) });
    const plain = await t.scope({ content: t.RECORD_STUB, contentJson: await word(W.text("ZZ Nothing to sign")) });
    const lines = [];
    for (const { id } of [scope, plain]) {
      const agreement = await t.agreement(id, [t.RECORD_STUB]);
      const { generatedDocumentId } = await db.serviceAgreement.findUniqueOrThrow({ where: { id: agreement.id } });
      await db.generatedDocument.update({ where: { id: generatedDocumentId }, data: { content: await letter(agreement.id) + "<p>Date: ____________</p>" } });
      const envelope = await db.esigningEnvelope.create({ data: { workspaceId: t.workspaceId, companyId: t.company.id, createdById: t.userId, title: "ZZ UX TEST", certificateId: "zz-" + agreement.id } });
      await db.esigningEnvelopeDocument.create({ data: { workspaceId: t.workspaceId, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId, fileName: "ZZ.pdf", originalHash: "0", pageCount: 1, sortOrder: 0, fileSize: 1 } });
      lines.push([(await loadAgreement(t.ctx, agreement.id)).items.map((item) => item.hasSignLine), (await findScopeLineWarnings(t.ctx, envelope.id)).length]);
    }
    expect(lines).toEqual([[[true], 1], [[false], 0]]);
  });

  it("goes into a backup and comes back whole: its start settings and heading, its Word version and file, and the agreement that prints it", async () => {
    const json = await word(W.text("ZZ Backed up"));
    const scope = await t.scope({ content: t.RECORD_STUB, contentJson: json });
    await db.templatePartial.update({ where: { id: scope.id }, data: { header: "ZZ HEAD", settings: SETTINGS } });
    const agreement = await t.agreement(scope.id, [t.RECORD_STUB]);
    await convertWordSection(t.ctx, { sectionId: scope.id, seenVersion: 1 });
    const state = async () => [await row(scope.id), await getPartialVersion(t.ctx, scope.id, 1), await getPartialVersion(t.ctx, scope.id, 2), await letter(agreement.id)];
    const first = await state();
    expect(first[3]).toContain("ZZ Backed up");
    const backup = await createWorkspaceBackup(t.ctx, { name: "ZZ UX TEST", backupType: "MANUAL" });
    expect(backup).toMatchObject({ status: "COMPLETED", errorMessage: null });
    await getStorageProvider().remove(json.oakDoc.storageKey);
    await db.templatePartialVersion.deleteMany({ where: { partialId: scope.id } });
    await db.templatePartial.update({ where: { id: scope.id }, data: { header: null, settings: { use: "on" }, content: "<p>ZZ gone</p>" } });
    await restoreWorkspaceBackup(t.ctx, { backupId: backup.id, confirm: "RESTORE" });
    expect(await state()).toEqual(first);
    expect(await getStorageProvider().exists(json.oakDoc.storageKey)).toBe(true);
    await restorePartialVersion(t.ctx, { partialId: scope.id, version: 1 });
    expect(await row(scope.id)).toMatchObject({ header: "ZZ HEAD", settings: SETTINGS, contentJson: json });
  }, 120_000);
});
