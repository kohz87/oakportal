import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createCompany } from "@/server/companies/create-company";
import { documentDetailPairs } from "@/app/(staff)/documents/generated/[id]/_lib/document-detail-pairs";
import { assertNoMissingPlaceholders } from "@/server/generation/assert-no-missing-placeholders";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { openSetupDocuments } from "@/server/generation/setup/open-setup-documents";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { listTemplates } from "@/server/templates/list-templates";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"],
  ["templates", "READ"], ["companies", "READ"], ["companies", "CREATE"],
];
const MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';

const field = (tag: string) => '<w:sdt><w:sdtPr><w:alias w:val="Field"/><w:tag w:val="' + tag + '"/><w:id w:val="1"/></w:sdtPr><w:sdtContent><w:r><w:t>{{' + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const para = (inner: string) => "<w:p>" + inner + "</w:p>";
const section = (tag: string, inner: string) =>
  '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent>' + inner + "</w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
const slot = '<w:sdt><w:sdtPr><w:tag w:val="resolution.items"/><w:id w:val="4"/></w:sdtPr><w:sdtContent><w:p><w:r><w:t>Resolutions here</w:t></w:r></w:p></w:sdtContent></w:sdt>';

async function setup(label: string, body: string, fieldTags: string[], category: string, master: Record<string, string>) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "2026" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "k", name: "Kopi Lane Holdings Pte Ltd" });
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const key = ws.id + "/templates/oakdoc/" + label + ".docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "T.docx", fileSize: bytes.byteLength, mimeType: MIME, fieldTags, storageKey: key, schemaVersion: 1 };
  const template = await db.documentTemplate.create({
    data: { workspaceId: ws.id, name: "Word " + label, content: "<p data-oakdoc-template=\"true\">x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders: [], category: category as "RESOLUTION", createdById: user.id },
  });
  return { ws, user, ctx, company, template, master };
}

async function generate(t: Awaited<ReturnType<typeof setup>>) {
  const started = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: t.master });
  const item = started.items[0]!;
  const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
  const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
  const xml = doc.docxFileId ? await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId)).bytes)).file("word/document.xml")!.async("string") : "";
  return { result, xml };
}

describe("Word templates: resolutions, address, contacts and officers", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("makes numbered resolutions and the resolution date from what was typed in the wizard", async () => {
    const t = await setup("wf-resolution", para(field("resolution.date")) + slot, ["resolution.date", "company.name"], "RESOLUTION", {
      "resolution.date": "2026-12-01",
      "resolution.items": "Resolutions of the company\n## APPOINTMENT\nRESOLVED that Alex Tan is appointed.",
    });
    const source = (await listGenerationSources(t.ctx)).templates.find((row) => row.id === t.template.id);
    expect(source?.placeholderKeys).toEqual(["resolution.date", "resolution.items"]);
    const { result, xml } = await generate(t);
    expect(result).toMatchObject({ status: "GENERATED", missing: [] });
    expect(xml).toContain("1 Dec 2026");
    expect(xml).toContain("<w:t>1.</w:t>");
    expect(xml).toContain("APPOINTMENT");
    expect(xml).toContain("RESOLVED that Alex Tan is appointed.");
    expect(xml).not.toContain("Resolutions here");
  });

  it("keeps the slot and lists the resolutions as missing when none were typed", async () => {
    const t = await setup("wf-noitems", slot, ["resolution.date"], "RESOLUTION", { "resolution.date": "1 Dec 2026" });
    const { result, xml } = await generate(t);
    expect(result.status).toBe("GENERATED");
    expect(result.missing).toEqual(["resolution.items"]);
    expect(xml).toContain("Resolutions here");
  });

  it("opens a template that starts with standard clauses, which a Word file cannot take in, says which are left out, and prints wording of its own", async () => {
    const t = await setup("wf-clauses", para(field("company.name")) + slot, ["company.name"], "RESOLUTION", {});
    const clause = { id: "a", kind: "PARTIAL", heading: "ZZ BANK", partialId: "zz-clause" };
    const own = { id: "b", kind: "CUSTOM", heading: "ZZ OWN", body: "RESOLVED so." };
    const open = async (sections: object[]) => {
      await db.documentTemplate.update({ where: { id: t.template.id }, data: { resolutionPreset: { subject: "", sections } } });
      return openSetupDocuments(t.ctx, { templateIds: [t.template.id], companyId: t.company.id, masterValues: {}, open: [t.template.id] });
    };
    const { documents, problems } = await open([clause, own]);
    expect(problems).toEqual([]);
    expect(documents[0]!.resolutions).toMatchObject({ items: [own], leftOut: ["ZZ BANK"], problems: {} });
    const { result, xml } = await generate(t);
    expect(result.status).toBe("GENERATED");
    expect(xml).toContain("ZZ OWN");
    expect(xml).not.toContain("ZZ BANK");
    // With clauses alone nothing is left to print, so the resolutions are still to be written.
    const bare = await open([clause]);
    expect(bare.problems).toEqual([]);
    expect(bare.documents[0]!).toMatchObject({ resolutions: { items: [], leftOut: ["ZZ BANK"] } });
    expect(bare.documents[0]!.live.state.fields["resolution.items"]).toMatchObject({ value: "" });
  });

  it("fills the address parts, the officers by role, and the contacts from the company record", async () => {
    const body = para(field("company.address.letter") + field("company.address.postalCode")) + section("repeat.officers.secretary", para(field("officer.name") + field("officer.role"))) + section("repeat.contacts", para(field("contact.name") + field("contact.email") + field("contact.role")));
    const t = await setup("wf-people", body, ["company.address.letter", "company.address.postalCode"], "LETTER", {});
    await db.companyAddress.create({
      data: { workspaceId: t.ws.id, companyId: t.company.id, addressType: "REGISTERED_OFFICE", block: "123", streetName: "Sample Street", level: "01", unit: "02", buildingName: "Sample Building", postalCode: "123456", country: "SINGAPORE", fullAddress: "123 Sample Street #01-02 Singapore 123456", isCurrent: true },
    });
    await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: t.company.id, role: "SECRETARY", name: "Mei Ling Tan", isCurrent: true } });
    await db.companyOfficer.create({ data: { workspaceId: t.ws.id, companyId: t.company.id, role: "DIRECTOR", name: "Alex Tan", isCurrent: true } });
    const contact = await db.contact.create({ data: { workspaceId: t.ws.id, fullName: "Jo Lim", contactType: "INDIVIDUAL" } });
    await db.companyContact.create({ data: { workspaceId: t.ws.id, companyId: t.company.id, contactId: contact.id, relationship: "Accountant" } });
    await db.contactDetail.create({ data: { workspaceId: t.ws.id, contactId: contact.id, detailType: "EMAIL", value: "jo@example.com", isPrimary: true } });
    const { result, xml } = await generate(t);
    expect(result).toMatchObject({ status: "GENERATED", missing: [] });
    expect(xml).toContain("Sample Building</w:t><w:br/><w:t>123 Sample Street, #01-02</w:t><w:br/><w:t>Singapore  123456</w:t>");
    expect(xml).toContain("Mei Ling Tan");
    expect(xml).toContain("Secretary");
    expect(xml).not.toContain("Alex Tan");
    expect(xml).toContain("Jo Lim");
    expect(xml).toContain("jo@example.com");
    expect(xml).toContain("Accountant");
  });

  it("prints a shareholder field Oakportal holds no record of blank, says so on the document, and still lets it be finalised", async () => {
    const body = section("repeat.shareholders", para(field("shareholder.name") + field("shareholder.address")));
    const t = await setup("wf-blank", body, ["shareholder.name", "shareholder.address"], "LETTER", {});
    await db.companyShareholder.create({ data: { workspaceId: t.ws.id, companyId: t.company.id, name: "Mary Lee", shareClass: "ORDINARY", numberOfShares: BigInt(100), isCurrent: true } });
    const started = await startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: {} });
    const item = started.items[0]!;
    const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(result).toMatchObject({ status: "GENERATED", missing: [] });
    const view = await getGeneratedDocument(t.ctx, { documentId: item.documentId });
    expect(view.document.leftBlank).toEqual(["shareholder.address"]);
    await expect(assertNoMissingPlaceholders(t.ctx, await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } }))).resolves.toBeUndefined();
    expect(documentDetailPairs({ companyId: null, companyName: "", createdByName: "", updatedAt: new Date(), leftBlank: view.document.leftBlank }, null).map((pair) => pair[0])).toContain("Left blank");
  });

  it("shows what a Word template still needs, and refuses it up front in plain words", async () => {
    const t = await setup("wf-needs", para(field("oakdoc.partial:abc")), ["company.name"], "LETTER", {});
    const row = (await listTemplates(t.ctx, {})).find((item) => item.id === t.template.id);
    expect(row).toMatchObject({ wordTemplate: true, wordFileMissing: false, wordNeeds: ["other Word sections"] });
    const sources = (await listGenerationSources(t.ctx)).templates.find((item) => item.id === t.template.id);
    expect(sources?.wordNeeds).toEqual(["other Word sections"]);
    await expect(startGenerationBatch(t.ctx, { templateIds: [t.template.id], companyIds: [t.company.id], masterValues: {} })).rejects.toThrow("Needs: other Word sections");
    const ready = await setup("wf-ready", para(field("company.name")), ["company.name"], "LETTER", {});
    expect((await listTemplates(ready.ctx, {})).find((item) => item.id === ready.template.id)?.wordNeeds).toEqual([]);
    expect(ValidationError).toBeDefined();
  });
});
