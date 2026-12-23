// @vitest-environment node
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction, Prisma } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { setField } from "@/lib/live-doc/set-field";
import type { CompanyAnswer } from "@/lib/templates/company-answers/company-answer-types";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { pickLiveAnswer } from "@/server/generation/live/pick-live-answer";
import type { PickedValue } from "@/server/generation/live/picked-answer";
import { refreshLetterValues } from "@/server/generation/live/refresh-letter-values";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Where live documents meet the fixes made to documents beside them: typed ID numbers, where a pick came from, the document's year.
const pdf = vi.hoisted(() => ({ during: null as null | (() => Promise<unknown>) }));
vi.mock("@/lib/pdf/html-to-pdf", () => ({
  htmlToPdf: async () => {
    await pdf.during?.();
    return new TextEncoder().encode("%PDF-1.4 ZZ UX TEST");
  },
}));

// Made-up numbers, not real people's. The first two read the same once masked.
const ONE = "S1234567D";
const TWO = "S9994567D";
const POST = "T7654321Z";
const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["companies", "READ"], ["contacts", "READ"]];
const line = (text: string): TiptapNode => ({ type: "paragraph", content: [{ type: "text", text }] });
const LINES = ["Nominee {{nominee.name}}, ID {{nominee.idNumber}}, of {{nominee.address}}.", "Closing {{closing}}: fees {{company.directorsFees}}.", "Bank {{bank}}."];
const PLACEHOLDERS = [
  { key: "nominee.name", label: "Nominee", valueType: "person", options: ["directors"] },
  { key: "nominee.idNumber" }, { key: "nominee.address" }, { key: "company.directorsFees" }, { key: "bank" },
  { key: "closing", label: "Closing", valueType: "date", documentYear: true },
];
const workspaces: string[] = [];
beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
});

async function setup(label: string, answer?: CompanyAnswer, content: TiptapNode[] = LINES.map(line)) {
  const user = await makeVaultUser(label, GRANTS);
  const { workspaceId, company, ctx } = user;
  workspaces.push(workspaceId);
  const contact = await db.contact.create({ data: { workspaceId, contactType: "INDIVIDUAL", fullName: "ZZ Linked" } });
  const post = await db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name: "ZZ Linked", contactId: contact.id, idNumberEncrypted: encryptText(POST), idNumberPrefix: "T", idNumberLast4: "321Z", idNumberHash: "zz-" + POST, identificationType: "NRIC" } });
  await db.companyOfficer.create({ data: { workspaceId, companyId: company.id, role: "DIRECTOR", name: "ZZ Stays" } });
  for (const [year, cents] of [[2024, 100000], [2025, 200000]] as const) await db.companyDirectorFee.create({ data: { workspaceId, companyId: company.id, financialYearEnd: new Date(year + "-12-31T00:00:00Z"), amountCents: BigInt(cents), currency: "USD" } });
  await db.company.update({ where: { id: company.id }, data: { financialYearEndDay: 31, financialYearEndMonth: 12 } });
  const template = await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Join", content: "", createdById: user.userId, placeholders: PLACEHOLDERS, contentJson: { type: "doc", content } as unknown as Prisma.InputJsonObject } });
  const key = "contact:" + contact.id;
  const started = await startGenerationBatch(ctx, { templateIds: [template.id], companyIds: [company.id], masterValues: { bank: "ZZ Bank", closing: "2024-12-31" }, companyAnswers: answer ? { [company.id]: { "nominee.name": "person" in answer ? { ...answer, person: key } : answer } } : {} });
  const { itemId, documentId } = started.items[0]!;
  const leave = () => db.companyOfficer.update({ where: { id: post.id }, data: { isCurrent: false, cessationDate: new Date(Date.now() - 20 * 86_400_000) } });
  const open = async () => {
    const { live, revision } = await getEditableDocument(ctx, { documentId });
    return { live: live!, revision };
  };
  const save = async (change: (live: LiveDocument) => LiveDocument) => {
    const { live, revision } = await open();
    const next = change(live);
    return saveLiveDocument(ctx, { documentId, revision, contentJson: next.doc, liveState: next.state });
  };
  return { ...user, key, documentId, ref: { batchId: started.batchId, itemId }, leave, open, save, row: () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } }) };
}
const put = (live: LiveDocument, values: Record<string, PickedValue>): LiveDocument => ({
  doc: live.doc,
  state: Object.entries(values).reduce((state, [key, value]) => setField(state, { key, person: null }, { ...value, at: new Date().toISOString(), byId: null }), live.state),
});
const typed = (value: string): PickedValue => ({ value, source: "person", sourceNote: null, idKey: null });

describe("live documents and the rules of the other documents (integration)", () => {
  it("a typed ID number prints in full after every save and restore, and is masked in all that is stored but the batch item", async () => {
    const t = await setup("join-typed", { text: "ZZ Typed", details: { "nominee.idNumber": ONE } });
    expect(await generateBatchItem(t.ctx, t.ref)).toMatchObject({ status: "GENERATED" });
    expect((await t.row()).content).toContain("ID " + ONE);
    const masked = async () => {
      const [doc, versions, audit] = [await t.row(), await db.generatedDocumentVersion.findMany({ where: { documentId: t.documentId } }), await db.auditLog.findMany({ where: { workspaceId: t.workspaceId } })];
      const text = JSON.stringify([doc.contentJson, doc.liveState, doc.placeholderData, versions, audit]);
      expect(text).not.toMatch(new RegExp(ONE + "|" + TWO));
      expect(text).toContain("S••••567D");
    };
    await masked();
    await t.save((live) => put(live, { bank: typed("ZZ Other") }));
    expect((await t.row()).content).toMatch(new RegExp("ID " + ONE + ".*Bank ZZ Other", "s"));
    // Another number that reads the same once masked is not the first one.
    await t.save((live) => put(live, { "nominee.idNumber": typed(TWO) }));
    expect((await t.row()).content).toContain("ID " + TWO);
    await masked();
    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 1, seenVersion: 3 });
    expect((await t.row()).content).toContain("ID " + ONE);
    await masked();
  });

  it("dots typed as a number, and a typed number of nobody here, are refused", async () => {
    const t = await setup("join-dots", { text: "ZZ Typed", details: { "nominee.idNumber": ONE } });
    await generateBatchItem(t.ctx, t.ref);
    await expect(t.save((live) => put(live, { "nominee.idNumber": typed("S••••999X") }))).rejects.toThrow("Type the whole ID number");
    await expect(t.save((live) => put(live, { "nominee.idNumber": { ...typed("S••••567D"), idKey: "typed:zz-other" } }))).rejects.toThrow("does not belong");
  });

  it("a listed person who has left is refused by name, picked now or just before; one found with Someone else is not", async () => {
    const t = await setup("join-left");
    await generateBatchItem(t.ctx, t.ref);
    const pick = (origin?: "listed" | "other") => pickLiveAnswer(t.ctx, { documentId: t.documentId, key: "nominee.name", answer: { person: t.key, ...(origin ? { origin } : {}) } });
    const before = await pick("listed");
    // A director who is a contact too comes from the company's record.
    expect(before["nominee.idNumber"]).toMatchObject({ value: "T••••321Z", source: "company" });
    await t.leave();
    const refusal = "ZZ Linked is no longer one of the people Kopi Lane Holdings Pte. Ltd. lists for this question. In the document, choose somebody else";
    for (const origin of ["listed", undefined] as const) await expect(pick(origin)).rejects.toThrow(refusal);
    await expect(t.save((live) => put(live, before))).rejects.toThrow(refusal);
    await db.contact.update({ where: { id: t.key.slice(8) }, data: { idNumberEncrypted: encryptText(ONE), idNumberPrefix: "S", idNumberLast4: ONE.slice(-4) } });
    const other = await pick("other");
    expect(other["nominee.name"]).toMatchObject({ source: "contact", sourceNote: "ZZ Linked" });
    await t.save((live) => put(live, other));
    expect((await t.row()).content).toContain("Nominee ZZ Linked, ID " + ONE);
  });

  it("a listed person who left between the start of the batch and the making is refused by name, and nothing is stored", async () => {
    const t = await setup("join-left-start", { person: "", origin: "listed" });
    await t.leave();
    expect(await generateBatchItem(t.ctx, t.ref)).toMatchObject({ status: "FAILED", message: expect.stringContaining("ZZ Linked is no longer one of the people") });
    expect(await t.row()).toMatchObject({ content: "", liveState: null, pdfFileId: null });
  });

  it("a letter's values read again: the named year decides the fees, a pick who left is refused, and a choice made in the letter stays", async () => {
    const t = await setup("join-letter", { person: "", origin: "listed" });
    await generateBatchItem(t.ctx, t.ref);
    expect((await t.row()).content).toContain("Closing 31 Dec 2024: fees USD 1,000.00.");
    await db.documentGenerationBatch.update({ where: { id: t.ref.batchId }, data: { masterFieldValues: { bank: "ZZ Bank", closing: "2025-12-31" } } });
    expect(await refreshLetterValues(t.ctx, t.documentId)).toEqual({ people: "", left: [], joined: [], missing: ["nominee.address"], blank: [], message: "" });
    expect((await t.row()).content).toContain("Closing 31 Dec 2025: fees USD 2,000.00.");
    // A year typed in the letter wins over the agreement's.
    await t.save((live) => put(live, { closing: typed("31 Dec 2024"), "company.directorsFees": { value: "", source: "company", sourceNote: null, idKey: null } }));
    await refreshLetterValues(t.ctx, t.documentId);
    expect((await t.row()).content).toContain("Closing 31 Dec 2024: fees USD 1,000.00.");

    await t.leave();
    await expect(refreshLetterValues(t.ctx, t.documentId)).rejects.toThrow("ZZ Linked is no longer one of the people");
    const stays = await db.companyOfficer.findFirstOrThrow({ where: { workspaceId: t.workspaceId, name: "ZZ Stays" } });
    const values = await pickLiveAnswer(t.ctx, { documentId: t.documentId, key: "nominee.name", answer: { person: "officer:" + stays.id, origin: "listed" } });
    await t.save((live) => put(live, values));
    await refreshLetterValues(t.ctx, t.documentId);
    expect((await t.row()).content).toContain("Nominee ZZ Stays, ID ");
  });

  it("a typed ID number survives reading a letter's values again without a new version", async () => {
    const t = await setup("join-letter-typed", { text: "ZZ Typed", details: { "nominee.idNumber": ONE, "nominee.address": "1 ZZ Road" } });
    await generateBatchItem(t.ctx, t.ref);
    await refreshLetterValues(t.ctx, t.documentId);
    expect(await db.generatedDocumentVersion.count({ where: { documentId: t.documentId } })).toBe(1);
    expect((await t.row()).content).toContain("ID " + ONE);
  });

  it("one year's fees are not saved under another year", async () => {
    const t = await setup("join-year");
    await generateBatchItem(t.ctx, t.ref);
    await expect(t.save((live) => put(live, { closing: typed("31 Dec 2025") }))).rejects.toThrow("another financial year");
    await t.save((live) => put(live, { closing: typed("31 Dec 2025"), "company.directorsFees": typed("USD 7.00") }));
    expect((await t.row()).content).toContain("Closing 31 Dec 2025: fees USD 7.00.");
  });

  it("the values automations read follow a save, and a restore brings them back with the live ones", async () => {
    const t = await setup("join-values");
    await generateBatchItem(t.ctx, t.ref);
    const first = await t.row();
    await t.save((live) => put(live, { bank: typed("ZZ Other") }));
    expect((await t.row()).placeholderData).toMatchObject({ bank: "ZZ Other", closing: "31 Dec 2024" });
    await restoreDocumentVersion(t.ctx, { documentId: t.documentId, number: 1, seenVersion: 2 });
    const back = await t.row();
    expect(back.placeholderData).toEqual(first.placeholderData);
    expect(back.liveState).toEqual(first.liveState);
  });

  it("a refused write leaves no PDF behind and keeps no typed number twice", async () => {
    const t = await setup("join-refused", { text: "ZZ Typed", details: { "nominee.idNumber": ONE } });
    const before = await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: t.ref.itemId } });
    pdf.during = async () => {
      pdf.during = null;
      await db.generatedDocument.update({ where: { id: t.documentId }, data: { status: "FINALIZED" } });
    };
    expect(await generateBatchItem(t.ctx, t.ref)).toMatchObject({ status: "FAILED" });
    expect(await db.storedFile.count({ where: { workspaceId: t.workspaceId } })).toBe(0);
    expect((await db.documentGenerationBatchItem.findUniqueOrThrow({ where: { id: t.ref.itemId } })).configuration).toEqual(before.configuration);
  });

  it("a reference to a section that is off is told when the document is made and when a letter is read again", async () => {
    const part = (id: string, use: "on" | "off", ...content: TiptapNode[]): TiptapNode => ({ type: "oakSection", attrs: newSectionAttrs(id, "ZZ " + id, use), content });
    const t = await setup("join-refs", undefined, [part("one", "on", { type: "paragraph", content: [{ type: "text", text: "See " }, { type: "oakRef", attrs: { sectionId: "two" } }] }), part("two", "off", line("Two"))]);
    const { message } = await generateBatchItem(t.ctx, t.ref);
    expect(message).toContain("1 reference points to a section this document does not have");
    expect(await refreshLetterValues(t.ctx, t.documentId)).toEqual({ people: "", left: [], joined: [], missing: [], blank: [], message });
  });
});
