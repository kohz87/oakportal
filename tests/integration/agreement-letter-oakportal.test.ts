import "./load-test-env";
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { chromePath } from "@/lib/pdf/chrome-path";
import type { SignAnchors } from "@/lib/pdf/sign-anchor-schema";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { renderTemplateHtml } from "@/lib/templates/render-template-html";
import { sanitizeTemplateHtml } from "@/lib/templates/sanitize-template-html";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { loadAgreement } from "@/server/agreements/load-agreement";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { sendAgreementForSigning } from "@/server/agreements/send-agreement-for-signing";
import { updateAgreementDraft } from "@/server/agreements/update-agreement-draft";
import { listUnassignedBlocks } from "@/server/esigning/anchors/list-unassigned-blocks";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { readStoredLive } from "@/server/generation/live/read-stored-live";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { renderDocumentDocx } from "@/server/generation/render-document-docx";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { listDocumentVersions } from "@/server/generation/versions/list-document-versions";
import { convertWordTemplate } from "@/server/templates/convert-word/convert-word-template";
import { getConversion } from "@/server/templates/convert-word/get-conversion";
import { planTemplateSwitch } from "@/server/templates/switch/plan-template-switch";
import { switchTemplate } from "@/server/templates/switch/switch-template";
import { agreementLetterSample } from "../helpers/agreement-letter-sample";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeRealPng } from "./helpers/make-real-png";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeVaultUser } from "./helpers/make-vault-user";

// LibreOffice is "not installed" here: the Word letter stays Word-only. The Oakportal letter is printed by the real Chrome.
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const GRANTS = ([
  "billing:CREATE", "billing:READ", "billing:UPDATE", "services:READ", "catalog:READ", "companies:READ", "templates:CREATE", "templates:READ", "templates:UPDATE", "automations:READ",
  "generation:CREATE", "generation:READ", "generation:UPDATE", "vault:CREATE", "vault:READ", "esigning:CREATE", "esigning:READ", "esigning:UPDATE",
].map((one) => one.split(":"))) as [string, PermissionAction][];

// The words of a page or a Word file, without what only one of the two writes between them.
const words = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#160;|&nbsp;/g, " ").replace(/\s+/g, " ").trim();

describe.skipIf(!existsSync(chromePath()))("an engagement letter from an Oakportal template", () => {
  let staff: Awaited<ReturnType<typeof makeVaultUser>>;
  let wordId = "";
  let madeId = "";
  let other = "";
  let variantId = "";
  const officers: { id: string; name: string }[] = [];

  const body = (templateId: string, more: object = {}) => ({
    primaryCompanyId: staff.company.id, relatedCompanyIds: [other], templateId, agreementDate: "2026-11-25", effectiveDate: "2026-12-01", termMonths: 24,
    representativeOfficerIds: [officers[1]!.id], signerOfficerIds: [officers[1]!.id, officers[0]!.id],
    items: [{ serviceVariantId: variantId, entityCompanyIds: [staff.company.id, other], startDate: "2026-12-01", endDate: null, fieldValues: {} }], ...more,
  });
  const document = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
  const anchors = async (id: string) => ((await document(id)).signAnchors as SignAnchors | null)?.anchors ?? [];
  const wordText = async (id: string) => {
    const xml = await (await JSZip.loadAsync((await readStoredFile(staff.ctx, (await document(id)).docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    return words(xml);
  };
  // What the fee table and the list of companies hold, line by line: the amounts and names the agreement gives.
  const amounts = (text: string) => text.match(/S\$[\d,.]+ [a-z ]*?(?:year|month|time)|\(ZZ UEN: \w+/g);

  beforeAll(async () => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
    staff = await makeVaultUser("agr-oak", GRANTS);
    // Signed in, everybody has a name; the letter prints who makes it.
    staff.ctx.actorName = "Mei Ling Tan";
    const workspaceId = staff.workspaceId;
    other = (await db.company.create({ data: { workspaceId, uen: "201812346K", name: "ZZ Sister Pte. Ltd." } })).id;
    for (const name of ["ZZ Ang", "ZZ Bala"]) {
      const contact = await db.contact.create({ data: { workspaceId, contactType: "INDIVIDUAL", fullName: name } });
      await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: name.toLowerCase().replace(" ", ".") + "@example.com" } });
      officers.push(await db.companyOfficer.create({ data: { workspaceId, companyId: staff.company.id, role: "DIRECTOR", name, contactId: contact.id, isCurrent: true } }));
    }
    const { variant } = await makeServiceCatalog(workspaceId);
    variantId = variant.id;
    const partial = await db.templatePartial.create({ data: { workspaceId, name: "ZZ_SOW", content: "<p>ZZ Scope of {{service.variantName}}.</p>", placeholders: [], category: "AGREEMENT", createdById: staff.userId } });
    await db.serviceVariant.update({ where: { id: variantId }, data: { sowPartialId: partial.id } });
    for (const [description, defaultAmountCents, billingFrequency] of [["ZZ Yearly fee", 220000, "ANNUALLY"], ["ZZ Setup", 12345, "ONE_TIME"]] as const) {
      await db.serviceVariantFeeTemplate.create({ data: { workspaceId, variantId, description, defaultAmountCents: BigInt(defaultAmountCents), billingFrequency } });
    }
    const bytes = await agreementLetterSample();
    const storageKey = workspaceId + "/templates/oakdoc/zz-letter.docx";
    await getStorageProvider().put(storageKey, bytes);
    const { scanOakDocFile } = await import("@/lib/templates/oak-doc/scan-oak-doc-file");
    const oakDoc = { storageKey, sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "ZZ.docx", fileSize: bytes.byteLength, fieldTags: (await scanOakDocFile(bytes)).controlTags, schemaVersion: 1 };
    wordId = (await db.documentTemplate.create({ data: { workspaceId, name: "ZZ UX TEST Engagement letter", category: "CONTRACT", compositionType: "SERVICE_AGREEMENT", content: "", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], createdById: staff.userId } })).id;
    madeId = (await convertWordTemplate(staff.ctx, wordId)).id;
  }, 60_000);
  afterAll(async () => {
    if (staff) await deleteTestWorkspace(db, staff.workspaceId);
  });

  it("is converted with nothing missing and the same words, and takes the Word letter's place in New agreement", async () => {
    const { report } = (await getConversion(staff.ctx, madeId))!;
    expect(report.notes.filter((note) => note.part === "missing")).toEqual([]);
    expect(report.words).toMatchObject({ ran: true, same: true });
    // The Word letter while it still stands: what the new one must print too.
    const inWord = await createAgreementDraft(staff.ctx, body(wordId));
    await generateEngagementLetter(staff.ctx, { agreementId: inWord.agreementId });
    const before = await wordText(inWord.generatedDocumentId);

    const { plan } = await planTemplateSwitch(staff.ctx, madeId);
    expect(plan.stops).toEqual([]);
    await switchTemplate(staff.ctx, { templateId: madeId, stamp: plan.stamp });
    expect(await db.documentTemplate.findUniqueOrThrow({ where: { id: madeId } })).toMatchObject({ isActive: true, compositionType: "SERVICE_AGREEMENT", category: "CONTRACT" });
    const options = await listAgreementFormOptions(staff.ctx, staff.company.id);
    expect(options.templates.map((one) => one.id)).toEqual([madeId]);
    expect(options.defaultTemplateId).toBe(madeId);

    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    const result = await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    expect(result.status).toBe("GENERATED");
    const text = words((await document(draft.generatedDocumentId)).content);
    expect(amounts(text)).toHaveLength(6);
    expect(amounts(text)).toEqual(amounts(before));
    for (const part of ["ZZ Scope of Annual compliance.", "ZZ Sister Pte. Ltd.", "ZZ Bala", "zz.bala@example.com", "25 Nov 2026", "2 years"]) expect([part, text.includes(part), before.includes(part)]).toEqual([part, true, true]);
    expect(text).not.toContain("{{agreement");
    // Downloaded as a Word file, it holds the same.
    const docx = await JSZip.loadAsync(await renderDocumentDocx(staff.ctx, await document(draft.generatedDocumentId)));
    const downloaded = await docx.file("word/document.xml")!.async("string");
    expect(amounts(words(downloaded))).toEqual(amounts(before));
    expect(downloaded).toMatch(/pageBreakBefore|w:br w:type="page"/);
  }, 60_000);

  it("reads the agreement again and keeps what was written in the letter", async () => {
    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    const doc = await document(draft.generatedDocumentId);
    const json = JSON.parse(JSON.stringify(doc.contentJson).replace("ZZ Dear client", "ZZ Dear old friend")) as TiptapNode;
    await saveLiveDocument(staff.ctx, { documentId: doc.id, revision: doc.revision, contentJson: json, liveState: doc.liveState });
    // Fees are read from the agreement only: a page that sends others is refused.
    const now = await document(doc.id);
    const forged = JSON.parse(JSON.stringify(now.liveState).replaceAll("2,200.00", "1.00")) as unknown;
    expect(forged).not.toEqual(now.liveState);
    await expect(saveLiveDocument(staff.ctx, { documentId: doc.id, revision: now.revision, contentJson: now.contentJson, liveState: forged })).rejects.toThrow();

    const rest = body(madeId);
    const fee = (companyId: string, amountCents: number) => ({ companyId, description: "ZZ New fee", amountCents, billingFrequency: "MONTHLY" as const });
    await updateAgreementDraft(staff.ctx, {
      ...rest, agreementId: draft.agreementId, relatedCompanyIds: [], termMonths: 12, signerOfficerIds: [officers[0]!.id, officers[1]!.id], representativeOfficerIds: [officers[0]!.id],
      items: [{ ...rest.items[0]!, entityCompanyIds: [staff.company.id], feeLines: [fee(staff.company.id, 98765)] }],
    });
    const result = await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    // Whom the agreement names is its own matter: nobody is asked whether they joined or left.
    expect(result).toMatchObject({ status: "GENERATED", people: "", left: [], joined: [] });
    const text = words((await document(doc.id)).content);
    expect(text).toContain("ZZ Dear old friend");
    expect(amounts(text)).toEqual(["S$987.65 per month", "(ZZ UEN: " + staff.company.uen]);
    expect(text).toContain("1 year");
    expect(text).not.toContain("ZZ Sister");
    const accepted = text.slice(text.indexOf("ZZ Accepted by the client"));
    expect(accepted.indexOf("ZZ Ang")).toBeLessThan(accepted.indexOf("ZZ Bala"));
    expect(text).toContain("zz.ang@example.com");
    expect(text).not.toContain("zz.bala@example.com");
  }, 60_000);

  it("takes a scope of work as large as a standard clause may be, and never stores a letter it could not open again", async () => {
    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    // One picture, small on paper and as many letters long as asked for: a PNG is read to its end mark, and what follows is passed over.
    const scope = (letters: number) => {
      const png = Buffer.from(makeRealPng(4, 4));
      const src = "data:image/png;base64," + Buffer.concat([png, Buffer.alloc(Math.floor(letters * 0.75) - png.length)]).toString("base64");
      return db.serviceAgreementItem.updateMany({ where: { agreementId: draft.agreementId }, data: { partialContentSnapshot: '<p>ZZ large scope</p><img src="' + src + '">' } });
    };
    await scope(1_500_000);
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    const large = await document(draft.generatedDocumentId);
    expect(large.content).toContain("ZZ large scope");
    expect(readStoredLive(large)).not.toBeNull();
    // Reading it once more works too.
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });

    await scope(4_200_000);
    const before = await document(draft.generatedDocumentId);
    await expect(generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId })).rejects.toThrow("The document is too large.");
    const after = await document(draft.generatedDocumentId);
    expect(after).toEqual(before);
    expect(readStoredLive(after)).not.toBeNull();
  }, 90_000);

  it("goes for signing with each signer's boxes on their own blocks, and the firm's left for a person", async () => {
    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    // The question of the letter itself has to be answered; a representative without a phone number does not stop it.
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    const doc = await document(draft.generatedDocumentId);
    const state = JSON.parse(JSON.stringify(doc.liveState)) as { fields: Record<string, { value: string; source: string }> };
    state.fields["custom.letter_note"] = { ...state.fields["custom.letter_note"]!, value: "ZZ noted", source: "person" };
    await saveLiveDocument(staff.ctx, { documentId: doc.id, revision: doc.revision, contentJson: doc.contentJson, liveState: state });
    expect((await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId })).missing).toEqual([]);
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId: draft.agreementId });
    const [fields, recipients, blocks] = await Promise.all([
      db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } }),
      db.esigningEnvelopeRecipient.findMany({ where: { envelopeId } }),
      anchors(doc.id),
    ]);
    const personOf = new Map(blocks.map((anchor) => [anchor.key, anchor.person?.name]));
    expect(fields.length).toBeGreaterThanOrEqual(5);
    // Every box stands on a block with the name of who signs it.
    for (const field of fields) expect(personOf.get(field.anchorKey!)).toBe(recipients.find((one) => one.id === field.recipientId)!.name);
    const signatures = (name: string) => fields.filter((field) => field.type === "SIGNATURE" && personOf.get(field.anchorKey!) === name).length;
    // Acceptance and statement of work for both, and a specimen for the one who is an authorised representative.
    expect([signatures("ZZ Ang"), signatures("ZZ Bala")]).toEqual([2, 3]);
    expect((await listUnassignedBlocks(staff.ctx, envelopeId)).map((block) => block.who)).toEqual(["The firm", "The firm"]);
  }, 90_000);

  it("says before signing that a scope of work from before holds a signature line nobody would be given", async () => {
    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    const view = async () => (await loadAgreement(staff.ctx, draft.agreementId)).items.map((item) => item.hasSignLine);
    expect(await view()).toEqual([false]);
    // As an agreement copies it: the block prints, without its marks.
    const signature = { type: "oakSignature", attrs: { role: "ZZ Director", fields: ["signature", "name", "date"] } };
    const block = renderTemplateHtml({ contentJson: { type: "doc", content: [signature] }, data: {}, partials: [] });
    await db.serviceAgreementItem.updateMany({ where: { agreementId: draft.agreementId }, data: { partialContentSnapshot: sanitizeTemplateHtml("<p>ZZ scope</p>" + block) } });
    expect(await view()).toEqual([true]);
    await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId });
    const doc = await document(draft.generatedDocumentId);
    expect(doc.content).toContain("ZZ Director");
    const state = JSON.parse(JSON.stringify(doc.liveState)) as { fields: Record<string, { value: string; source: string }> };
    state.fields["custom.letter_note"] = { ...state.fields["custom.letter_note"]!, value: "ZZ noted", source: "person" };
    await saveLiveDocument(staff.ctx, { documentId: doc.id, revision: doc.revision, contentJson: doc.contentJson, liveState: state });
    const { envelopeId } = await sendAgreementForSigning(staff.ctx, { agreementId: draft.agreementId });
    const warnings = (await validateEnvelopeForSend(staff.ctx, { envelopeId })).warnings.filter((one) => one.includes("scope of work"));
    expect(warnings).toEqual([expect.stringMatching(/line to sign or fill in inside the scope of work of Annual compliance, with no signature field\. Put one there/)]);
  }, 90_000);

  // Regression: the letter was refused for the old text of its template on every press, also when that was put right.
  it("is made from its template as it is now when the text it was started with can't be printed", async () => {
    const draft = await createAgreementDraft(staff.ctx, body(madeId));
    const { contentJson, version, name, category, compositionType, pageSize } = await db.documentTemplate.findUniqueOrThrow({ where: { id: madeId } });
    const right = contentJson as unknown as TiptapNode;
    const stray = { type: "paragraph", content: [{ type: "text", text: "ZZ see {{> ZZ_SOW}} here" }] };
    const [first, ...rest] = right.content!;
    const keep = async (at: number, json: TiptapNode) => {
      const data = { contentJson: json as object };
      await db.documentTemplateVersion.deleteMany({ where: { templateId: madeId, version: at } });
      await db.documentTemplateVersion.create({ data: { ...data, workspaceId: staff.workspaceId, templateId: madeId, version: at, name, category, compositionType, pageSize, content: "", reason: "EDITED" } });
      await db.documentTemplate.update({ where: { id: madeId }, data: { ...data, version: at } });
    };
    await keep(version, { ...right, content: [{ ...first!, content: [...first!.content!, stray] }, ...rest] });
    await expect(generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId })).rejects.toThrow("cannot be made: its section “ZZ_SOW”");
    await keep(version + 1, right);
    // Checked as for a new agreement: a template that is no engagement letter any more is not taken.
    await db.documentTemplate.update({ where: { id: madeId }, data: { name: "ZZ UX TEST Notice", category: "OTHER" } });
    await expect(generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId })).rejects.toThrow("not an engagement letter");
    expect(await document(draft.generatedDocumentId)).toMatchObject({ templateVersion: version, content: "" });
    await db.documentTemplate.update({ where: { id: madeId }, data: { name, category } });
    expect((await generateEngagementLetter(staff.ctx, { agreementId: draft.agreementId })).status).toBe("GENERATED");
    expect(words((await document(draft.generatedDocumentId)).content)).toContain("ZZ Scope of Annual compliance.");
    expect((await listDocumentVersions(staff.ctx, draft.generatedDocumentId)).map(({ renewed }) => renewed)).toEqual(["Made from version " + (version + 1) + " of the template; version " + version + " couldn't be printed"]);
  }, 60_000);

  it("is refused without an agreement, in plain words", async () => {
    const started = await startGenerationBatch(staff.ctx, { templateIds: [madeId], companyIds: [staff.company.id], masterValues: {} });
    const result = await renderBatchItem(staff.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toContain("can only be made for an agreement");
  });
});
