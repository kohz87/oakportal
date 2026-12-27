import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createAgreementDraft } from "@/server/agreements/create-agreement-draft";
import { generateEngagementLetter } from "@/server/agreements/generate-engagement-letter";
import { listAgreementFormOptions } from "@/server/agreements/list-agreement-form-options";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { createCompany } from "@/server/companies/create-company";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { runMcpTool } from "@/server/mcp/run-mcp-tool";
import { generateDocumentTool } from "@/server/mcp/tools/generate-document";
import { listTemplatesTool } from "@/server/mcp/tools/list-templates";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeServiceCatalog } from "./helpers/make-service-catalog";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";
import { uniqueSuffix } from "./helpers/unique-suffix";
import { wordSample } from "../helpers/word-sample";

// LibreOffice is "not installed" here: a Word letter stays Word-only.
vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const GRANTS: [string, PermissionAction][] = [
  ["billing", "CREATE"], ["billing", "READ"], ["billing", "UPDATE"],
  ["services", "CREATE"], ["services", "READ"], ["services", "UPDATE"],
  ["catalog", "READ"], ["companies", "CREATE"], ["companies", "READ"], ["templates", "READ"],
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"],
  ["vault", "CREATE"], ["vault", "READ"],
];
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';

const SLOTS = ["agreement.serviceSections", "agreement.feeTable", "agreement.entityAppendix"];

function control(tag: string): string {
  if (SLOTS.includes(tag)) {
    return '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="5"/></w:sdtPr><w:sdtContent><w:p><w:r><w:t>Slot ' + tag + "</w:t></w:r></w:p></w:sdtContent></w:sdt>";
  }
  if (tag.startsWith("repeat.")) {
    const name = tag === "repeat.signers" ? "signer.name" : "authorisedRepresentative.name";
    return '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent><w:p><w:sdt><w:sdtPr><w:tag w:val="' + name + '"/><w:id w:val="4"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + name + '}}</w:t></w:r></w:sdtContent></w:sdt></w:p></w:sdtContent></w:sdt></w:sdtContent></w:sdt>';
  }
  return '<w:p><w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + '}}</w:t></w:r></w:sdtContent></w:sdt></w:p>';
}

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
});

async function setup(label: string, tags: string[]) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const primary = await createCompany(ctx, { uen: "2026" + uniqueSuffix().slice(0, 5).toLowerCase() + "K", name: "Kopi Lane Holdings Pte Ltd" });
  const officer = await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: primary.id, role: "DIRECTOR", name: "Mei Ling Tan", isCurrent: true } });
  const catalog = await makeServiceCatalog(ws.id);
  const partial = await db.templatePartial.create({
    data: { workspaceId: ws.id, name: "SOW_Test_" + uniqueSuffix(), content: "<p>Annual compliance.</p>", placeholders: [], category: "AGREEMENT", createdById: user.id },
  });
  await db.serviceVariant.update({ where: { id: catalog.variant.id }, data: { sowPartialId: partial.id } });
  await db.serviceVariantFeeTemplate.create({
    data: { workspaceId: ws.id, variantId: catalog.variant.id, description: "Annual secretarial fee", defaultAmountCents: BigInt(220000), billingFrequency: "ANNUALLY" },
  });
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + tags.map(control).join("") + "</w:body></w:document>");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const key = ws.id + "/templates/oakdoc/letter-" + label + ".docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "Letter.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags: tags, storageKey: key, schemaVersion: 1 };
  const template = await db.documentTemplate.create({
    data: { workspaceId: ws.id, name: "Engagement letter (Word)", content: '<p data-oakdoc-template="true">Word-format template.</p>', contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], category: "CONTRACT", createdById: user.id },
  });
  return { ws, ctx, primary, officer, catalog, template };
}

describe("a Word template in agreements, MCP and agent generation", () => {
  it("makes an engagement letter from a ready Word template, with the agreement's dates and term", async () => {
    const t = await setup("wa-letter", ["company.name", "agreement.agreementDate", "agreement.effectiveDate", "agreement.term", "repeat.signers", "repeat.authorisedRepresentatives"]);
    const options = await listAgreementFormOptions(t.ctx, t.primary.id);
    expect(options.templates.find((item) => item.id === t.template.id)).toMatchObject({ wordTemplate: true, wordFileMissing: false });
    const draft = await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id,
      relatedCompanyIds: [],
      templateId: t.template.id,
      agreementDate: "2026-11-25",
      effectiveDate: null,
      termMonths: 24,
      representativeOfficerIds: [t.officer.id],
      signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    const result = await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
    expect(result.status).toBe("GENERATED");
    // GH15: the agreement names no effective date, so the letter asks for it and prints no other in its place.
    expect(result.missing).toEqual(["agreement.effectiveDate"]);
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: draft.generatedDocumentId } });
    expect(doc.pdfFileId).toBeNull();
    const xml = await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    expect(xml).toContain("Kopi Lane Holdings Pte Ltd");
    expect(xml.match(/25 Nov 2026/g)).toHaveLength(1);
    expect(xml).toContain("2 years");
    expect(xml.match(/\{\{agreement[^}]*/g)).toEqual(["{{agreement.effectiveDate"]);
    expect(xml).not.toContain("{{signer.name}}");
    expect(xml.match(/Mei Ling Tan/g)?.length).toBe(2);
  });

  it("prints the answer in words as it stands, and takes no day for it", async () => {
    const t = await setup("wa-words", ["company.name", "agreement.effectiveDate"]);
    const started = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.primary.id], masterValues: { "agreement.effectiveDate": "the date of signing" } });
    expect(await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId })).toMatchObject({ status: "GENERATED", missing: [] });
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: started.items[0]!.documentId } });
    const xml = await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    expect(xml).toContain("the date of signing");
  });

  it("fills an engagement letter's services, fees and companies from the agreement", async () => {
    const t = await setup("wa-slots", ["company.name", "agreement.serviceSections", "agreement.feeTable", "agreement.entityAppendix"]);
    const options = await listAgreementFormOptions(t.ctx, t.primary.id);
    expect(options.templates.find((item) => item.id === t.template.id)).toMatchObject({ wordTemplate: true, wordFileMissing: false, wordNeeds: [] });
    const draft = await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id,
      relatedCompanyIds: [],
      templateId: t.template.id,
      agreementDate: "2026-11-25",
      effectiveDate: null,
      termMonths: 12,
      representativeOfficerIds: [t.officer.id],
      signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    const result = await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
    expect(result.status).toBe("GENERATED");
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { id: draft.generatedDocumentId } });
    const xml = await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    const text = xml.replace(/<[^>]+>/g, "|").replace(/\|+/g, "|");
    expect(text).toContain("Annual compliance.");
    expect(text).toContain("Annual secretarial fee|S$2,200.00 per year");
    expect(text).toContain("1. Kopi Lane Holdings Pte Ltd (UEN:");
    expect(xml).not.toContain("Slot agreement");
  });

  it("refuses a service whose scope of work is a Word file that is not here, rather than print its notice", async () => {
    const t = await setup("wa-wordsow", ["company.name", "agreement.serviceSections"]);
    const variant = await db.serviceVariant.findUniqueOrThrow({ where: { id: t.catalog.variant.id } });
    await db.templatePartial.update({ where: { id: variant.sowPartialId! }, data: { contentJson: { oakDoc: { storageKey: "x", sha256: "a".repeat(64) } } } });
    const draft = await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id,
      relatedCompanyIds: [],
      templateId: t.template.id,
      agreementDate: "2026-11-25",
      effectiveDate: null,
      termMonths: 12,
      representativeOfficerIds: [t.officer.id],
      signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    await expect(generateEngagementLetter(t.ctx, { agreementId: draft.agreementId })).rejects.toThrow("The scope of work for Annual compliance can't be printed. Its Word file has not been brought over from Oakcloud.");
  });

  it("does not stop a Word letter that prints only the fees for a scope of work that cannot be printed", async () => {
    const t = await setup("wa-feesonly", ["company.name", "agreement.feeTable"]);
    const variant = await db.serviceVariant.findUniqueOrThrow({ where: { id: t.catalog.variant.id } });
    await db.templatePartial.update({ where: { id: variant.sowPartialId! }, data: { contentJson: { oakDoc: { storageKey: "x", sha256: "a".repeat(64) } } } });
    const draft = await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id, relatedCompanyIds: [], templateId: t.template.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12, representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    expect((await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId })).status).toBe("GENERATED");
  });

  it("does not stop a Word letter whose services stand behind a condition that is not met, and stops one where it is", async () => {
    const t = await setup("wa-condition", ["company.name"]);
    const variant = await db.serviceVariant.findUniqueOrThrow({ where: { id: t.catalog.variant.id } });
    await db.templatePartial.update({ where: { id: variant.sowPartialId! }, data: { contentJson: { oakDoc: { storageKey: "x", sha256: "a".repeat(64) } } } });
    const W = wordSample();
    const letter = async (body: string) => {
      const bytes = await W.file(W.text("ZZ Letter") + body, { on: { field: "company.uen", operator: "truthy" }, off: { field: "company.uen", operator: "equals", value: "ZZ none" } });
      const key = t.ws.id + "/templates/oakdoc/letter-" + uniqueSuffix() + ".docx";
      await getStorageProvider().put(key, bytes);
      const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "Letter.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags: [], storageKey: key, schemaVersion: 1 };
      await db.documentTemplate.update({ where: { id: t.template.id }, data: { contentJson: { oakDoc, oakDocPartials: [] } } });
      const draft = await createAgreementDraft(t.ctx, {
        primaryCompanyId: t.primary.id, relatedCompanyIds: [], templateId: t.template.id, agreementDate: "2026-11-25", effectiveDate: null, termMonths: 12, representativeOfficerIds: [t.officer.id], signerOfficerIds: [t.officer.id],
        items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
      });
      await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
      const { docxFileId } = await db.generatedDocument.findFirstOrThrow({ where: { id: draft.generatedDocumentId } });
      return (await JSZip.loadAsync((await readStoredFile(t.ctx, docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    };
    const slot = () => W.control("agreement.serviceSections", W.text("ZZ Slot"));
    for (const body of [W.when("off", slot()), W.when("on", W.when("off", slot())), W.when("off", W.when("on", slot()))]) {
      const xml = await letter(body);
      expect(xml).toContain("ZZ Letter");
      expect(xml).not.toMatch(/Scope of work|ZZ Slot|partial/i);
    }
    for (const body of [W.when("on", slot()), slot(), W.when("off", slot()) + slot()]) await expect(letter(body)).rejects.toThrow("The scope of work for Annual compliance can't be printed.");
  });

  it("will not make such a letter without an agreement (the generation wizard sends people to New agreement)", async () => {
    const t = await setup("wa-noagr", ["company.name", "agreement.feeTable"]);
    const sources = (await listGenerationSources(t.ctx)).templates.find((item) => item.id === t.template.id);
    expect(sources?.wordNeeds).toEqual(["an agreement (use New agreement)"]);
    const started = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.primary.id], masterValues: {} });
    const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: started.items[0]!.itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toContain("can only be made for an agreement");
  });

  it("will not finalise a Word-only document, and says why", async () => {
    const t = await setup("wa-final", ["company.name"]);
    const draft = await createAgreementDraft(t.ctx, {
      primaryCompanyId: t.primary.id,
      relatedCompanyIds: [],
      templateId: t.template.id,
      agreementDate: "2026-11-25",
      effectiveDate: null,
      termMonths: 12,
      representativeOfficerIds: [t.officer.id],
      signerOfficerIds: [t.officer.id],
      items: [{ serviceVariantId: t.catalog.variant.id, entityCompanyIds: [t.primary.id], startDate: "2026-12-01", endDate: null, fieldValues: {} }],
    });
    await generateEngagementLetter(t.ctx, { agreementId: draft.agreementId });
    await expect(finaliseGeneratedDocument(t.ctx, { documentId: draft.generatedDocumentId })).rejects.toThrow("PDF not available yet: LibreOffice isn't installed on the server. Finalising needs a PDF.");
  });

  it("lists a ready Word template for agents with its questions, and hides one whose file is missing", async () => {
    const t = await setup("wa-mcp", ["company.name", "custom.venue", "selectedDirector.name"]);
    const missing = await db.documentTemplate.create({
      data: { workspaceId: t.ws.id, name: "Lost letter", content: "<p>x</p>", contentJson: { oakDoc: { sha256: "a".repeat(64), fileName: "Lost.docx", fileSize: 1, mimeType: MIME, fieldTags: [], storageKey: t.ws.id + "/templates/oakdoc/nope.docx", schemaVersion: 1 } }, placeholders: [], createdById: t.ctx.userId! },
    });
    await db.mcpToolSetting.create({ data: { workspaceId: t.ws.id, toolName: "list_templates", enabled: true } });
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Desk helper (agent)" };
    const result = await runMcpTool({ ctx: agent, tool: listTemplatesTool, args: {}, scopes: ["list_templates"], tokenId: "token-wa-mcp" });
    const text = JSON.stringify(result.content);
    expect(text).toContain("Engagement letter (Word)");
    expect(text).not.toContain(missing.id);
    expect(text).toContain("custom.venue");
    expect(text).toContain("selectedDirector.name");
  });

  it("accepts an agent's answers for a Word template's custom fields, and no others", async () => {
    const t = await setup("wa-agent", ["company.name", "custom.venue"]);
    const agent = { ...t.ctx, actor: "agent" as const, channel: "mcp" as const, actorName: "Desk helper (agent)" };
    await db.mcpToolSetting.create({ data: { workspaceId: t.ws.id, toolName: "generate_document", enabled: true } });
    const call = (answers: Record<string, string>, tokenId: string) =>
      runMcpTool({ ctx: agent, tool: generateDocumentTool, args: { templateId: t.template.id, companyId: t.primary.id, answers }, scopes: ["generate_document"], tokenId });
    const refused = await call({ "custom.other": "x" }, "token-wa-agent-1");
    expect(refused.isError).toBe(true);
    expect(await db.generatedDocument.count({ where: { workspaceId: t.ws.id } })).toBe(0);
    const done = await call({ "custom.venue": "Boardroom" }, "token-wa-agent-2");
    expect(done.isError).toBeFalsy();
    const doc = await db.generatedDocument.findFirstOrThrow({ where: { workspaceId: t.ws.id } });
    expect(doc.docxFileId).not.toBeNull();
  });
});
