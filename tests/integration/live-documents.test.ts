// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { setField } from "@/lib/live-doc/set-field";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { SectionAttrs } from "@/lib/templates/sections/oak-node-schemas";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { pickLiveAnswer } from "@/server/generation/live/pick-live-answer";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { compareDocumentVersions } from "@/server/generation/versions/compare-document-versions";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { uniqueSuffix } from "./helpers/unique-suffix";

// The PDF itself is not under test here; the document's text is.
const pdf = vi.hoisted(() => ({ during: null as null | (() => Promise<unknown>) }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => {
    await pdf.during?.();
    return new TextEncoder().encode("%PDF-1.4 ZZ UX TEST");
  },
}));

// Made-up numbers, not real people's.
const TAN = "S1234567D";
const LIM = "T7654321Z";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "CREATE"], ["companies", "READ"], ["contacts", "READ"], ["vault", "CREATE"], ["vault", "READ"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const section = (id: string, attrs: Partial<SectionAttrs>, ...lines: string[]): TiptapNode => ({ type: "oakSection", attrs: { ...newSectionAttrs(id, "ZZ " + id, "on"), ...attrs }, content: lines.map(line) });
const TEMPLATE: TiptapNode = {
  type: "doc",
  content: [
    section("open", { use: "required" }, "Of {{company.name}} on {{meeting.date}}.", "{{> zz_clause}}"),
    section("nominee", { use: "off", rule: { field: "has_nominee", op: "equals", value: "Yes" } }, "Nominee {{nominee.name}}, ID {{nominee.idNumber}}."),
    section("people", {}, "{{#each officers as officer}}", "Director {{officer.name}}, {{officer.idNumber}}", "{{/each}}"),
  ],
};
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, values: Record<string, string> = { "meeting.date": "2026-12-01", has_nominee: "No" }) {
  const user = await makeVaultUser(label, GRANTS);
  workspaces.push(user.workspaceId);
  const officer = (name: string, id: string) =>
    db.companyOfficer.create({ data: { workspaceId: user.workspaceId, companyId: user.company.id, role: "DIRECTOR", name, idNumberEncrypted: encryptText(id), idNumberPrefix: id.slice(0, 1), idNumberLast4: id.slice(-4), idNumberHash: "zz-" + id, identificationType: "NRIC" } });
  const [tan, lim] = [await officer("ZZ Tan", TAN), await officer("ZZ Lim", LIM)];
  const partial = await db.templatePartial.create({ data: { workspaceId: user.workspaceId, name: "zz_clause", content: "", contentJson: { type: "doc", content: [line("Clause for {{company.name}}.")] } as unknown as Prisma.InputJsonObject, createdById: user.userId } });
  const { value: template } = await createTemplate(user.ctx, { name: "ZZ UX TEST Live", category: "RESOLUTION", pageSize: "A4", contentJson: TEMPLATE });
  const kept = (template.placeholders as { key: string }[]).filter((entry) => entry.key !== "nominee.name");
  await db.documentTemplate.update({ where: { id: template.id }, data: { placeholders: [...kept, { type: "field", key: "nominee.name", valueType: "person", options: ["directors"] }] as Prisma.InputJsonArray } });
  const started = await startGenerationBatch(user.ctx, { templateIds: [template.id], companyIds: [user.company.id], masterValues: values });
  const { itemId, documentId } = started.items[0]!;
  const ref = { batchId: started.batchId, itemId };
  expect(await generateBatchItem(user.ctx, ref)).toMatchObject({ status: "GENERATED", message: "" });
  return { ...user, tan, lim, partial, template, ref, documentId };
}
const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
async function open(ctx: Ctx, documentId: string) {
  const { live, revision } = await getEditableDocument(ctx, { documentId });
  return { live: live!, revision };
}
const save = (ctx: Ctx, documentId: string, revision: number, live: LiveDocument) => saveLiveDocument(ctx, { documentId, revision, contentJson: live.doc, liveState: live.state });
const typed = (live: LiveDocument, key: string, value: string): LiveDocument => ({ ...live, state: setField(live.state, { key, person: null }, { value, source: "person", sourceNote: null, idKey: null, at: "2020-01-01T00:00:00.000Z", byId: "zz-forged" }) });
// Everything stored that must never hold a full ID number.
async function storedBeside(workspaceId: string) {
  const [audit, versions, documents, items] = await Promise.all([
    db.auditLog.findMany({ where: { workspaceId } }),
    db.generatedDocumentVersion.findMany({ where: { workspaceId } }),
    db.generatedDocument.findMany({ where: { workspaceId }, select: { contentJson: true, liveState: true, placeholderData: true } }),
    db.documentGenerationBatchItem.findMany({ where: { workspaceId } }),
  ]);
  return JSON.stringify({ audit, versions, documents, items }, (_key, value: unknown) => (typeof value === "bigint" ? String(value) : value));
}

describe("live documents (integration)", () => {
  it("are made whole, and nothing done to the template or its clause reaches them", async () => {
    const t = await setup("live-made");
    const made = await row(t.documentId);
    expect(made.content).toContain("Of Kopi Lane Holdings Pte. Ltd. on 1 Dec 2026.");
    expect(made.content).toContain("Clause for Kopi Lane Holdings Pte. Ltd.</p>");
    expect(made.content).toContain("Director ZZ Tan, " + TAN);
    await db.templatePartial.update({ where: { id: t.partial.id }, data: { contentJson: { type: "doc", content: [line("Changed")] } as unknown as Prisma.InputJsonObject } });
    await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: { type: "doc", content: [line("Changed")] } as unknown as Prisma.InputJsonObject, name: "Changed", version: 9, deletedAt: new Date() } });
    expect(await row(t.documentId)).toEqual(made);
    const { live, revision } = await open(t.ctx, t.documentId);
    await save(t.ctx, t.documentId, revision, typed(live, "meeting.date", "2 Dec 2026"));
    expect((await row(t.documentId)).content).toBe(made.content.replaceAll("1 Dec 2026", "2 Dec 2026"));
    expect(await storedBeside(t.workspaceId)).not.toMatch(new RegExp(TAN + "|" + LIM));
  });

  it("a save changes values, sections and wording, writes who and when itself, and names no value in the audit", async () => {
    const t = await setup("live-save");
    const { live, revision } = await open(t.ctx, t.documentId);
    let next = toggleSection(typed(live, "meeting.date", "ZZ {{company.uen}} <b>"), "people", false, "person");
    next = { ...next, doc: { ...next.doc, content: next.doc.content!.map((node) => ({ ...node, content: [...node.content!, line("My own words <i>")] })) } };
    expect(await save(t.ctx, t.documentId, revision, next)).toEqual({ revision: revision + 1, number: 2 });
    const stored = await row(t.documentId);
    expect(stored.content).toContain("on ZZ {{company.uen}} &lt;b&gt;.");
    expect(stored.content).toContain("<p>My own words &lt;i&gt;</p>");
    expect(stored.content).not.toContain("Director");
    const opened = await open(t.ctx, t.documentId);
    expect(opened.live.state.fields["meeting.date"]).toMatchObject({ byId: t.userId, source: "person" });
    expect(opened.live.state.fields["meeting.date"]!.at.slice(0, 4)).not.toBe("2020");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: t.workspaceId, action: "DOCUMENT_CONTENT_EDITED" } });
    expect(audit.summary).toMatch(/^Changed 1 field, turned off 1 section, edited the text in /);
    expect(JSON.stringify(audit)).not.toMatch(/ZZ \{\{|My own words/);

    // Back to the first version, then forward again: text, values and sections come back as they were.
    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 1, seenVersion: 2 });
    expect((await open(t.ctx, t.documentId)).live).toEqual(live);
    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 2, seenVersion: 3 });
    expect((await open(t.ctx, t.documentId)).live).toEqual(opened.live);
    expect((await row(t.documentId)).content).toBe(stored.content);
    const compared = await compareDocumentVersions(t.ctx, t.documentId, 1, 2);
    expect(JSON.stringify(compared.rows)).toContain("My own words");
    expect(JSON.stringify(compared)).not.toContain(TAN);
  });

  it("two people saving: the second is refused and nothing of theirs is kept", async () => {
    const t = await setup("live-two");
    const { live, revision } = await open(t.ctx, t.documentId);
    const results = await Promise.allSettled([save(t.ctx, t.documentId, revision, typed(live, "meeting.date", "A")), save(t.ctx, t.documentId, revision, typed(live, "meeting.date", "B"))]);
    expect(results.map((one) => one.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect(await db.generatedDocumentVersion.count({ where: { documentId: t.documentId } })).toBe(2);
    await expect(save(t.ctx, t.documentId, revision, live)).rejects.toBeInstanceOf(ConflictError);
  });

  it("an envelope sent while the page is being printed stops the save", async () => {
    const t = await setup("live-sent");
    const { live, revision } = await open(t.ctx, t.documentId);
    pdf.during = async () => {
      pdf.during = null;
      const envelope = await db.esigningEnvelope.create({ data: { workspaceId: t.workspaceId, createdById: t.userId, title: "ZZ UX TEST", status: "SENT", certificateId: "zz-" + uniqueSuffix() } });
      await db.esigningEnvelopeDocument.create({ data: { workspaceId: t.workspaceId, envelopeId: envelope.id, sourceKind: "GENERATED", generatedDocumentId: t.documentId, fileName: "zz.pdf", originalHash: "h", pageCount: 1, sortOrder: 0, fileSize: 1 } });
    };
    await expect(save(t.ctx, t.documentId, revision, typed(live, "meeting.date", "X"))).rejects.toThrow("out for signing");
    expect((await row(t.documentId)).revision).toBe(revision);
  });

  it("the same draft is not made again, and its record is left as it was", async () => {
    const t = await setup("live-again");
    const [before, item] = [await row(t.documentId), await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: t.ref.itemId } })];
    await expect(generateBatchItem(t.ctx, t.ref)).rejects.toThrow("Make a new document instead");
    expect(await row(t.documentId)).toEqual(before);
    expect(await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: t.ref.itemId } })).toEqual(item);
  });

  it("a blank stops finalising only while its section is on", async () => {
    const t = await setup("live-blank", { "meeting.date": "2026-12-01", has_nominee: "Yes" });
    const { live, revision } = await open(t.ctx, t.documentId);
    expect(findBlanks(live)).toHaveLength(2);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: t.documentId })).rejects.toThrow("Fill the 2 blanks first");
    await save(t.ctx, t.documentId, revision, toggleSection(live, "nominee", false, "person"));
    await finaliseGeneratedDocument(t.ctx, { documentId: t.documentId });
    expect((await row(t.documentId)).status).toBe("FINALIZED");
  });

  it("a person picked in the document prints their full number; someone else's number cannot be asked for", async () => {
    const t = await setup("live-pick", { "meeting.date": "2026-12-01", has_nominee: "Yes" });
    const { live, revision } = await open(t.ctx, t.documentId);
    const picked = await pickLiveAnswer(t.ctx, { documentId: t.documentId, key: "nominee.name", answer: { person: "officer:" + t.lim.id } });
    expect(picked).toMatchObject({ "nominee.name": { value: "ZZ Lim", idKey: null }, "nominee.idNumber": { value: "T••••321Z", idKey: "officer:" + t.lim.id } });
    const put = (values: typeof picked): LiveDocument => ({ ...live, state: Object.entries(values).reduce((state, [key, value]) => setField(state, { key, person: null }, { ...value, at: new Date().toISOString(), byId: null }), live.state) });
    const other = await makeVaultUser("live-pick-other", GRANTS);
    workspaces.push(other.workspaceId);
    const contact = await db.contact.create({ data: { workspaceId: other.workspaceId, contactType: "INDIVIDUAL", fullName: "ZZ Elsewhere", idNumberEncrypted: encryptText(TAN), idNumberPrefix: "S", idNumberLast4: TAN.slice(-4) } });
    for (const idKey of ["contact:" + contact.id, "officer:zz-nobody", "officer:" + t.tan.id]) {
      await expect(save(t.ctx, t.documentId, revision, put({ ...picked, "nominee.idNumber": { ...picked["nominee.idNumber"]!, idKey } }))).rejects.toThrow(ValidationError);
    }
    await expect(pickLiveAnswer(t.ctx, { documentId: t.documentId, key: "nominee.name", answer: { person: "officer:zz-nobody" } })).rejects.toThrow(ValidationError);
    await save(t.ctx, t.documentId, revision, put(picked));
    expect((await row(t.documentId)).content).toContain("Nominee ZZ Lim, ID " + LIM + ".");

    // The record goes: the number is a blank, never a masked one, and finalising waits for it.
    await db.companyOfficer.delete({ where: { id: t.lim.id } });
    const again = await open(t.ctx, t.documentId);
    await save(t.ctx, t.documentId, again.revision, again.live);
    const after = await row(t.documentId);
    expect(after.content).not.toMatch(/T••••|T7654321Z/);
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: t.documentId })).rejects.toThrow("blank");
    expect(await storedBeside(t.workspaceId)).not.toMatch(new RegExp(TAN + "|" + LIM));
  });

  it("a letter's values are read again; its wording, typed values and ticks stay", async () => {
    const t = await setup("live-letter");
    const { live, revision } = await open(t.ctx, t.documentId);
    let mine = toggleSection(typed(live, "has_nominee", "Maybe"), "nominee", true, "person");
    mine = { ...mine, doc: { ...mine.doc, content: mine.doc.content!.map((node, i) => (i === 0 ? { ...node, content: [...node.content!, line("My own words")] } : node)) } };
    await save(t.ctx, t.documentId, revision, mine);
    await db.documentGenerationBatch.update({ where: { id: t.ref.batchId }, data: { masterFieldValues: { "meeting.date": "2027-03-04", has_nominee: "No" } } });
    await db.companyOfficer.update({ where: { id: t.tan.id }, data: { name: "ZZ Tan Married" } });
    expect(await refreshLetterValues(t.ctx, t.documentId)).toEqual({ people: "", left: [], joined: [], missing: ["nominee.name", "nominee.idNumber"], blank: [], message: "" });
    const { content } = await row(t.documentId);
    for (const words of ["on 4 Mar 2027.", "My own words", "Director ZZ Tan Married", "Nominee "]) expect(content).toContain(words);
    expect((await open(t.ctx, t.documentId)).live.state.fields.has_nominee!.value).toBe("Maybe");
    const count = await db.generatedDocumentVersion.count({ where: { documentId: t.documentId } });
    await refreshLetterValues(t.ctx, t.documentId);
    expect(await db.generatedDocumentVersion.count({ where: { documentId: t.documentId } })).toBe(count);
  });
});
