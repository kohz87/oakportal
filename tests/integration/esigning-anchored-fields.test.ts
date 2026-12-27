import "./load-test-env";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import { readStoredFile } from "@/lib/storage/read-file";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { idNumberFields } from "@/server/companies/id-number-fields";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { suggestSignatureFields } from "@/server/esigning/suggest-signature-fields";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { generateBatchItem } from "@/server/generation/generate-batch-item";
import { renderDocumentPdf } from "@/server/generation/render-document-pdf";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { storedSignAnchors } from "@/server/generation/stored-sign-anchors";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const GRANTS = (["generation:CREATE", "generation:READ", "generation:UPDATE", "templates:READ", "templates:CREATE", "companies:READ", "vault:CREATE", "vault:READ", "esigning:CREATE", "esigning:READ", "esigning:UPDATE"].map((one) => one.split(":"))) as [string, PermissionAction][];
const line = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const content = [
  line("ZZ UX TEST resolution"),
  { type: "oakSection", attrs: { ...newSectionAttrs("sign", "ZZ Signatures", "on"), repeat: "directors" }, content: [{ type: "oakSignature", attrs: { role: "Director", fields: ["signature", "date"] } }] },
  { type: "oakSection", attrs: newSectionAttrs("witness", "ZZ Witness", "on"), content: [{ type: "oakSignature", attrs: { role: "Witness", fields: ["signature"] } }] },
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let documentId = "";
const officers: { id: string; name: string }[] = [];

// The real Chrome, not a stand-in: the point of these tests is where the text ends up on paper.
describe.skipIf(!existsSync(chromePath()))("the boxes of signature blocks", () => {
  const document = () => db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
  const anchors = async () => (((await document()).signAnchors as SignAnchors | null)?.anchors ?? []);
  const fieldsOf = (envelopeId: string) => db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
  const rowOf = (envelopeId: string) => db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } });
  const signer = (name: string, more: object = {}) => ({ name, email: name.toLowerCase().replace(/\W+/g, ".") + "@example.com", type: "SIGNER" as const, ...more });

  // The document is in one draft at a time (assertInNoOtherDraft).
  const closeDrafts = () => db.esigningEnvelope.updateMany({ where: { workspaceId: staff.workspaceId, status: "DRAFT" }, data: { status: "VOIDED" } });
  async function envelope(recipients: ReturnType<typeof signer>[]) {
    await closeDrafts();
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST Resolution", companyId: staff.company.id });
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: documentId } });
    const saved = await setEnvelopeRecipients(staff.ctx, { envelopeId, signingOrder: "PARALLEL", recipients });
    return { envelopeId, added, saved };
  }
  // The document is unlocked, its text changed and printed, and it is finalised again, as a person does from its page.
  async function change(edit: (html: string) => string) {
    await unlockGeneratedDocument(staff.ctx, { documentId, reason: "ZZ UX TEST change" });
    const doc = await document();
    const html = edit(doc.content);
    const pdf = await renderDocumentPdf(staff.ctx, doc, html);
    await db.generatedDocument.update({ where: { id: documentId }, data: { content: html, pdfFileId: pdf.id, signAnchors: storedSignAnchors(pdf.id, pdf.signAnchors), revision: { increment: 1 } } });
    await finaliseGeneratedDocument(staff.ctx, { documentId });
  }

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("esign-anchored", GRANTS);
    mocks.ctx = staff.ctx;
    // Two directors of one name, with ID numbers of their own.
    for (const [index, name] of ["ZZ Tan", "ZZ Tan", "ZZ Lim"].entries()) {
      officers.push(await db.companyOfficer.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, role: "DIRECTOR", name, ...idNumberFields("S123456" + index + "D") } }));
    }
    const templateId = (await createTemplate(staff.ctx, { name: "ZZ UX TEST Resolution", category: "RESOLUTION", pageSize: "A4", contentJson: { type: "doc", content } })).value.id;
    const started = await startGenerationBatch(staff.ctx, { templateIds: [templateId], companyIds: [staff.company.id], masterValues: {} } as Parameters<typeof startGenerationBatch>[1]);
    documentId = started.items[0]!.documentId!;
    await generateBatchItem(staff.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    await finaliseGeneratedDocument(staff.ctx, { documentId });
  }, 60_000);
  afterAll(async () => {
    if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("go to the matching signer, by record, never by the name", async () => {
    const [first, second, lim] = officers;
    const { envelopeId, saved } = await envelope([signer("ZZ Tan", { officerId: second!.id }), signer("ZZ Lim", { officerId: lim!.id }), signer("ZZ Tan Two")]);
    const fields = await fieldsOf(envelopeId);
    expect(saved.placedFieldIds.sort()).toEqual(fields.map((field) => field.id).sort());
    const personOf = new Map((await anchors()).map((anchor) => [anchor.key, anchor.person?.key]));
    const who = Object.fromEntries(saved.recipients.map((one) => [one.id, one.name]));
    expect(fields.map((field) => [who[field.recipientId], field.type, personOf.get(field.anchorKey!)])).toEqual([
      ["ZZ Lim", "SIGNATURE", "officer:" + lim!.id],
      ["ZZ Lim", "DATE_SIGNED", "officer:" + lim!.id],
      ["ZZ Tan", "SIGNATURE", "officer:" + second!.id],
      ["ZZ Tan", "DATE_SIGNED", "officer:" + second!.id],
    ]);
    // The other Tan and the witness wait for a person.
    const waiting = await listUnassignedBlocks(staff.ctx, envelopeId);
    expect(waiting.map((block) => block.who)).toEqual(["ZZ Tan, Director", "Witness"]);
    expect(waiting[0]!.key).toContain(first!.id);
    // Auto-place adds nothing by guess, and says who is left.
    expect(await suggestSignatureFields(staff.ctx, { envelopeId })).toEqual({ count: 0, notice: "No fields were added to the signature blocks of the documents. Choose who signs for: ZZ Tan, Director; Witness." });
    expect(await fieldsOf(envelopeId)).toHaveLength(4);
  }, 60_000);

  it("move with the text in a draft envelope, and stay in one that was sent; a box a person placed stays and is pointed out", async () => {
    const people = [signer("ZZ Tan", { officerId: officers[0]!.id }), signer("ZZ Lim", { officerId: officers[2]!.id })];
    const sent = await envelope(people);
    await sendEnvelope(staff.ctx, { envelopeId: sent.envelopeId });
    const draft = await envelope(people);
    // A person assigns the witness block, moves the last date line, and adds a box of their own.
    const row = await rowOf(draft.envelopeId);
    const input = (field: Awaited<ReturnType<typeof fieldsOf>>[number]) => ({ envelopeDocumentId: row.id, recipientId: field.recipientId, page: field.pageNumber, x: field.xPercent, y: field.yPercent, width: field.widthPercent, height: field.heightPercent, type: field.type as "SIGNATURE", label: field.label ?? "" });
    const placed = (await fieldsOf(draft.envelopeId)).map(input);
    const witness = (await listUnassignedBlocks(staff.ctx, draft.envelopeId)).find((block) => block.who === "Witness")!.boxes[0]!;
    const lim = draft.saved.recipients[1]!.id;
    const moved = { ...placed[3]!, x: 0.5 };
    await setEnvelopeFields(staff.ctx, {
      envelopeId: draft.envelopeId,
      fields: [...placed.slice(0, 3), moved, { envelopeDocumentId: row.id, recipientId: lim, page: witness.pageNumber, x: witness.xPercent, y: witness.yPercent, width: witness.widthPercent, height: witness.heightPercent, type: "SIGNATURE", label: "" }],
    });
    const before = await fieldsOf(draft.envelopeId);
    expect(before.map((field) => field.anchorKey !== null)).toEqual([true, true, true, false, true]);
    // The other Tan's block has nobody, and that is said each time.
    const open = expect.stringContaining("has a signature block with no signature field: ZZ Tan, Director (page ") as string;
    expect((await validateEnvelopeForSend(staff.ctx, { envelopeId: draft.envelopeId })).warnings).toEqual([open]);

    // One envelope as sent, by its status alone: unlocking is refused while a document is out for signing, so this one was voided.
    await expect(unlockGeneratedDocument(staff.ctx, { documentId, reason: "ZZ UX TEST change" })).rejects.toThrow(/out for signing/);
    await db.esigningEnvelope.update({ where: { id: sent.envelopeId }, data: { status: "VOIDED" } });
    const sentBefore = { fields: await fieldsOf(sent.envelopeId), row: await rowOf(sent.envelopeId) };

    await change((html) => html.replace("ZZ UX TEST resolution", "ZZ UX TEST resolution" + "</p><p>ZZ more text.".repeat(60)));

    expect({ fields: await fieldsOf(sent.envelopeId), row: await rowOf(sent.envelopeId) }).toEqual(sentBefore);
    const after = await fieldsOf(draft.envelopeId);
    const now = new Map((await anchors()).map((anchor) => [anchor.key, anchor]));
    for (const field of after.filter((one) => one.anchorKey !== null)) {
      const anchor = now.get(field.anchorKey!)!;
      expect([field.pageNumber, field.xPercent, field.yPercent]).toEqual([anchor.page, anchor.x, anchor.y]);
      expect(field.pageNumber).toBeGreaterThan(1);
    }
    expect(after.map((field) => field.id)).toEqual(before.map((field) => field.id));
    expect(after[3]).toMatchObject({ pageNumber: 1, xPercent: 0.5, anchorKey: null });
    // The envelope holds the file that is stored now, so it can be signed and completed.
    const stored = await readStoredFile(staff.ctx, (await document()).pdfFileId!);
    const newRow = await rowOf(draft.envelopeId);
    expect(newRow.originalHash).toBe(createHash("sha256").update(stored.bytes).digest("hex"));
    expect(newRow.pageCount).toBeGreaterThan(1);
    const textMoved = newRow.fileName + " was changed and finalised again. Check the 1 field you placed on it yourself: the text may have moved.";
    const warning = expect.arrayContaining([textMoved, open]) as string[];
    const check = await validateEnvelopeForSend(staff.ctx, { envelopeId: draft.envelopeId });
    expect(check).toMatchObject({ ok: true, warnings: warning });
    // Saving the same boxes keeps the warning; moving the one it is about ends it.
    const same = (await fieldsOf(draft.envelopeId)).map(input);
    await setEnvelopeFields(staff.ctx, { envelopeId: draft.envelopeId, fields: same });
    expect((await validateEnvelopeForSend(staff.ctx, { envelopeId: draft.envelopeId })).warnings).toEqual(warning);
    await setEnvelopeFields(staff.ctx, { envelopeId: draft.envelopeId, fields: same.map((field, index) => (index === 3 ? { ...field, page: 2 } : field)) });
    expect((await validateEnvelopeForSend(staff.ctx, { envelopeId: draft.envelopeId })).warnings).toEqual([open]);

    // A block that is gone takes its boxes along; the others stay.
    const block = /<div style="break-inside:avoid[^>]*>(?:(?!<\/div>)[\s\S])*Witness[\s\S]*?<\/div>/;
    await change((html) => (expect(html).toMatch(block), html.replace(block, "")));
    expect((await fieldsOf(draft.envelopeId)).map((field) => field.type)).toEqual(["SIGNATURE", "DATE_SIGNED", "SIGNATURE", "DATE_SIGNED"]);

    // A copy as a new draft still knows which boxes stand on a block.
    await db.esigningEnvelope.update({ where: { id: draft.envelopeId }, data: { status: "VOIDED" } });
    const copy = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: draft.envelopeId });
    expect((await fieldsOf(copy.envelopeId)).map((field) => field.anchorKey)).toEqual((await fieldsOf(draft.envelopeId)).map((field) => field.anchorKey));
  }, 90_000);

  it("are placed for the signers already chosen when the document is added after them", async () => {
    await closeDrafts();
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST Later", companyId: staff.company.id });
    const saved = await setEnvelopeRecipients(staff.ctx, { envelopeId, signingOrder: "PARALLEL", recipients: [signer("ZZ Lim", { officerId: officers[2]!.id })] });
    expect(saved.placedFieldIds).toEqual([]);
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: documentId } });
    expect(added.placedFieldIds).toHaveLength(2);
    expect(await db.esigningRecipientDocument.count({ where: { recipientId: saved.recipients[0]!.id, documentId: added.envelopeDocumentId } })).toBe(1);
  });
});
