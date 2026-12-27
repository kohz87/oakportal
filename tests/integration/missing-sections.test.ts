import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { runPrepareDocumentStep } from "@/server/automations/actions/documents/run-prepare-document-step";
import { enableAutomation } from "@/server/automations/enable-automation";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { checkGeneratedSources } from "@/server/esigning/check-generated-sources";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateAgentDocument } from "@/server/generation/generate-agent-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { purgeDeletedBefore } from "@/server/recycle-bin/purge-deleted-before";
import { restorePartial } from "@/server/recycle-bin/restore-partial";
import { restoreTemplate } from "@/server/recycle-bin/restore-template";
import { clearTemplates } from "@/server/templates/clear/clear-templates";
import { moveToBin } from "@/server/templates/clear/move-to-bin";
import { undoBinGroup } from "@/server/templates/clear/undo-bin-group";
import { updateTemplate } from "@/server/templates/update-template";
import { claimedRecordStep } from "./helpers/claimed-record-step";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeAutomation } from "./helpers/make-automation";
import { makeClearFixture } from "./helpers/make-clear-fixture";
import { makeRole } from "./helpers/make-role";
import { planClearing } from "./helpers/plan-clearing";

vi.mock("@/lib/pdf/html-to-signable-pdf", () => ({ htmlToSignablePdf: async ({ html }: { html: string }) => ({ bytes: Buffer.from("%PDF-1.4 ZZ UX TEST " + html), anchors: [] }) }));

type Fixture = Awaited<ReturnType<typeof makeClearFixture>>;
const made: string[] = [];
const fixture = async (label: string) => {
  const t = await makeClearFixture(label);
  made.push(t.ws.id);
  return t;
};
afterAll(async () => {
  for (const id of made) await deleteTestWorkspace(db, id);
});
const PLAIN = "ZZ UX TEST Plain letter";
const FOOT_IN_BIN = PLAIN + " cannot be made: its section “ZZ foot” is in the recycle bin. Restore it there, or take it out of the template.";
const clear = async (t: Fixture) => clearTemplates(t.owner, { go: await planClearing(t.owner), word: "REMOVE" });
const refusal = (doing: Promise<unknown>) => doing.then(() => "done", (err: Error) => err.message);
const open = (t: Fixture, templateId: string, more: object = {}) => openSetupDocuments(t.owner, { templateIds: [templateId], companyId: t.companies[0]!.id, open: [templateId], ...more });
const generate = (t: Fixture, batch: Awaited<ReturnType<Fixture["start"]>>) => generateBatchItem(t.owner, { batchId: batch.batchId, itemId: batch.items[0]!.itemId });
const stored = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
const bin = (id: string) => db.templatePartial.update({ where: { id }, data: { deletedAt: new Date() } });
// A made draft as those from before live documents are: printed text, and no live values.
const older = (id: string) => db.generatedDocument.update({ where: { id }, data: { liveState: Prisma.DbNull } });

describe("restoring a template brings back the sections it prints (integration)", () => {
  it("one template of a clearing comes back with its sections, however deep, and prints as it did", async () => {
    const t = await fixture("missing-restore");
    const before = await t.make(t.plain.id);
    const words = (await stored(before.documentId)).content;
    await clear(t);
    expect(await restoreTemplate(t.owner, { id: t.plain.id })).toEqual({ id: t.plain.id, sections: ["ZZ foot", "ZZ inner"], missing: [] });
    expect((await t.rows()).sections.filter((one) => one.deletedAt === null).map((one) => one.id)).toEqual(expect.arrayContaining([t.foot.id, t.inner.id]));
    expect(await db.auditLog.count({ where: { workspaceId: t.ws.id, action: "PARTIAL_RESTORED", resourceId: { in: [t.foot.id, t.inner.id] } } })).toBe(2);
    expect((await open(t, t.plain.id)).problems).toEqual([]);
    const again = await t.make(t.plain.id);
    expect((await stored(again.documentId)).content).toBe(words);
    // Its standard resolutions are kept by id, not by name.
    expect(await restoreTemplate(t.owner, { id: t.presetTemplate.id })).toEqual({ id: t.presetTemplate.id, sections: ["ZZ standard"], missing: [] });
  });

  it("names what cannot come back: a section removed for good, and one this person may not restore", async () => {
    const t = await fixture("missing-restore-not");
    await clear(t);
    await db.templatePartial.delete({ where: { id: t.inner.id } });
    await db.templatePartial.delete({ where: { id: t.standard.id } });
    expect(await restoreTemplate(t.owner, { id: t.plain.id })).toEqual({ id: t.plain.id, sections: ["ZZ foot"], missing: ["inner"] });
    expect(await restoreTemplate(t.owner, { id: t.presetTemplate.id })).toEqual({ id: t.presetTemplate.id, sections: [], missing: ["ZZ"] });
    await moveToBin(t.owner, { templateIds: [t.plain.id], sectionIds: [t.foot.id] });
    const role = await makeRole(t.ws.id, [["templates", "UPDATE"]]);
    expect(await restoreTemplate({ ...t.owner, roleId: role.id }, { id: t.plain.id })).toEqual({ id: t.plain.id, sections: [], missing: ["ZZ foot", "inner"] });
    expect(await refusal(t.start([t.plain.id]))).toContain("“ZZ foot” is in the recycle bin");
  });

  it("a section comes back with the ones inside it, and a group with what its templates print but which went another time", async () => {
    const t = await fixture("missing-restore-group");
    const alone = await moveToBin(t.owner, { templateIds: [t.plain.id] });
    await moveToBin(t.owner, { sectionIds: [t.foot.id, t.inner.id] });
    expect(await restorePartial(t.owner, { id: t.foot.id })).toEqual({ id: t.foot.id, sections: ["ZZ inner"], missing: [] });
    await moveToBin(t.owner, { sectionIds: [t.foot.id, t.inner.id] });
    expect(await undoBinGroup(t.owner, { groupId: alone.groupId })).toMatchObject({ templates: 1, sections: 2, others: 0 });
    expect((await t.make(t.plain.id)).status).toBe("GENERATED");
  });
});

describe("no document is made without one of its sections (integration)", () => {
  it("a section in the bin: the page says so by name, and starting is refused with the same words", async () => {
    const t = await fixture("missing-start");
    await bin(t.foot.id);
    const page = await open(t, t.plain.id);
    expect(page.problems).toEqual([{ templateId: t.plain.id, message: FOOT_IN_BIN, text: true }]);
    expect(await refusal(t.start([t.plain.id]))).toBe(FOOT_IN_BIN);
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    // Another template goes on.
    expect((await open(t, t.used.id)).problems).toEqual([]);
    await t.start([t.used.id]);
  });

  it("a section inside another, one that is not there, and one without text Oakportal can print", async () => {
    const t = await fixture("missing-kinds");
    await bin(t.inner.id);
    expect(await refusal(t.start([t.plain.id]))).toContain("its section “ZZ inner” is in the recycle bin");
    // As an imported section from before the editor is: words, and nothing to print them from.
    await db.templatePartial.update({ where: { id: t.inner.id }, data: { deletedAt: null, contentJson: Prisma.DbNull, content: "<p>ZZ</p>" } });
    expect(await refusal(t.start([t.plain.id]))).toContain("its section “ZZ inner” has no text that can be printed. Open it in Setup › Templates › Sections, check its wording and publish it.");
    await db.templatePartial.delete({ where: { id: t.inner.id } });
    expect(await refusal(t.start([t.plain.id]))).toBe(PLAIN + " cannot be made: its section “inner” is not there any more. Take it out of the template.");
    // A template whose standard resolution prints it.
    await db.templatePartial.update({ where: { id: t.standard.id }, data: { contentJson: t.doc("ZZ", "{{> inner}}") as object } });
    const slot: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ", "required"), repeat: "resolutions" }, content: t.doc("{{resolution.wording}}").content }] };
    await db.documentTemplate.update({ where: { id: t.presetTemplate.id }, data: { contentJson: slot as object } });
    expect(await refusal(t.start([t.presetTemplate.id]))).toContain("its section “inner” is not there any more");
  });

  it("a batch that was started finishes with a section that went to the bin since, and is refused when it is gone for good", async () => {
    const t = await fixture("missing-started");
    const [one, two] = [await t.start([t.plain.id]), await t.start([t.plain.id])];
    await clear(t);
    expect((await generate(t, one)).status).toBe("GENERATED");
    expect((await stored(one.items[0]!.documentId)).content).toContain("ZZ inner words");
    await db.templatePartial.delete({ where: { id: t.foot.id } });
    expect(await refusal(generate(t, two))).toContain("its section “foot” is not there any more");
    expect(await stored(two.items[0]!.documentId)).toMatchObject({ content: "", pdfFileId: null });
  });

  it("making a document again is refused while its section is in the bin, and leaves the document as it was", async () => {
    const t = await fixture("missing-again");
    const batch = await t.start([t.plain.id]);
    await generate(t, batch);
    const id = batch.items[0]!.documentId;
    await older(id);
    await bin(t.foot.id);
    const before = [await stored(id), await db.documentGenerationBatchItem.findFirstOrThrow({ where: { generatedDocumentId: id } })];
    expect(await refusal(generate(t, batch))).toBe(FOOT_IN_BIN);
    expect([await stored(id), await db.documentGenerationBatchItem.findFirstOrThrow({ where: { generatedDocumentId: id } })]).toEqual(before);
    await restorePartial(t.owner, { id: t.foot.id });
    expect((await generate(t, batch)).status).toBe("GENERATED");
  });

  it("a document made before this that says a section is missing is neither finalised nor sent, and stays as it is", async () => {
    const t = await fixture("missing-made");
    for (const action of ["CREATE", "READ", "UPDATE"] as const) await db.rolePermission.create({ data: { roleId: t.owner.roleId!, resource: "esigning", action } });
    const { documentId } = await t.make(t.plain.id);
    const envelope = await createEnvelopeDraft(t.owner, { title: "ZZ UX TEST", companyId: t.companies[0]!.id });
    const whole = await stored(documentId);
    const spoiled = await db.generatedDocument.update({ where: { id: documentId }, data: { content: whole.content.replace("ZZ foot words", "[missing <em>partial</em>: foot]") } });
    const words = "“ZZ foot” was missing when " + spoiled.title + " was made: its text says “[missing partial: foot]”. Write the wording in its place, or make the document again.";
    expect(await refusal(finaliseGeneratedDocument(t.owner, { documentId }))).toBe(words);
    expect(await stored(documentId)).toEqual(spoiled);
    // One that was finalised before this.
    await db.generatedDocument.update({ where: { id: documentId }, data: { status: "FINALIZED" } });
    const add = () => addEnvelopeDocument(t.owner, { envelopeId: envelope.envelopeId, source: { kind: "GENERATED", generatedDocumentId: documentId } });
    expect(await refusal(add())).toBe(words);
    // And one that was in an envelope already.
    const row = await db.esigningEnvelopeDocument.create({ data: { workspaceId: t.ws.id, envelopeId: envelope.envelopeId, sourceKind: "GENERATED", generatedDocumentId: documentId, fileName: "ZZ.pdf", originalFileName: "ZZ.pdf", originalHash: (await db.storedFile.findUniqueOrThrow({ where: { id: whole.pdfFileId! } })).sha256, pageCount: 1, sortOrder: 0, fileSize: 1 } });
    expect((await checkGeneratedSources(t.owner, envelope.envelopeId)).map((one) => [one.id, one.problem])).toEqual([[row.id, words]]);
    await db.generatedDocument.update({ where: { id: documentId }, data: { content: whole.content } });
    expect((await checkGeneratedSources(t.owner, envelope.envelopeId))[0]!.problem).toBeNull();
  });

  it("an automation is not turned on with it, its step stops, and Score is refused: all in the same words", async () => {
    const t = await fixture("missing-automation");
    await bin(t.foot.id);
    const row = await makeAutomation({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED", status: "PAUSED" });
    await db.automationStep.create({ data: { workspaceId: t.ws.id, automationId: row.id, position: 0, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.plain.id], values: {} } } });
    await expect(enableAutomation(t.owner, { automationId: row.id })).rejects.toMatchObject({ problems: [FOOT_IN_BIN] });
    const step = await claimedRecordStep({ workspaceId: t.ws.id, ownerId: t.ownerId, trigger: "COMPANY_CREATED", subjectId: t.companies[0]!.id, actionType: "PREPARE_DOCUMENT", config: { templateIds: [t.plain.id], values: {} } });
    expect(await refusal(runPrepareDocumentStep(step.adapterInput))).toBe(FOOT_IN_BIN);
    const score: Ctx = { ...t.owner, actor: "agent", channel: "mcp", agentAct: "generate_document", actorName: "ZZ Score" };
    expect(await refusal(generateAgentDocument(score, { templateId: t.plain.id, companyId: t.companies[0]!.id, answers: {} }))).toBe(FOOT_IN_BIN);
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id, templateId: t.plain.id } })).toBe(0);
  });

  it("a template made while a clearing ran, whose section went, is refused", async () => {
    const t = await fixture("missing-late");
    const go = await planClearing(t.owner);
    let late = "";
    await db.$transaction(async (tx) => {
      late = (await tx.documentTemplate.create({ data: { workspaceId: t.ws.id, name: "ZZ UX TEST Late", content: "", contentJson: t.doc("{{> loose}}") as object, createdById: t.ownerId } })).id;
      await clearTemplates(t.owner, { go, word: "REMOVE" });
    }, { timeout: 60_000 });
    expect(await refusal(t.start([late]))).toContain("its section “ZZ loose” is in the recycle bin");
  });
});

describe("the purge keeps what an unfinished batch prints (integration)", () => {
  it("by the version it was started with, and by its own resolutions; made, it goes the next time", async () => {
    const t = await fixture("missing-purge");
    const slot: TiptapNode = { type: "doc", content: [{ type: "oakSection", attrs: { ...newSectionAttrs("slot", "ZZ", "required"), repeat: "resolutions" }, content: t.doc("{{resolution.wording}}").content }] };
    await db.documentTemplate.update({ where: { id: t.presetTemplate.id }, data: { contentJson: slot as object } });
    const letter = await t.start([t.plain.id]);
    const [companyId, id] = [t.companies[0]!.id, t.presetTemplate.id];
    const list = await startGenerationBatch(t.owner, { templateIds: [id], companyIds: [companyId], fillDefaults: true, own: { [companyId]: { [id]: { resolutions: { subject: "", items: [{ id: "x1", kind: "PARTIAL", heading: "ZZ", partialId: t.loose.id }] } } } } });
    // The next version of the letter has no section.
    await updateTemplate(t.owner, t.plain.id, { name: PLAIN, category: "LETTER", pageSize: "A4", contentJson: t.doc("Dear {{company.name}},") });
    await clear(t);
    const left = async () => (await db.templatePartial.findMany({ where: { workspaceId: t.ws.id, deletedAt: { not: null } }, orderBy: { name: "asc" }, select: { name: true } })).map((one) => one.name);
    await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
    // "standard" is what a template that has to stay in the bin starts with.
    expect(await left()).toEqual(["foot", "inner", "loose", "standard"]);
    for (const batch of [letter, list]) expect((await generate(t, batch)).status).toBe("GENERATED");
    expect((await stored(letter.items[0]!.documentId)).content).toContain("ZZ inner words");
    expect((await stored(list.items[0]!.documentId)).content).toContain("ZZ loose words");
    await purgeDeletedBefore(t.owner, new Date(Date.now() + 1000));
    expect(await left()).toEqual(["standard"]);
  });
});
