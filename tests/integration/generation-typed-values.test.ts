// @vitest-environment node
import "./load-test-env";
import { createHash } from "node:crypto";
import JSZip from "jszip";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ValidationError } from "@/lib/errors";
import { getStorageProvider } from "@/lib/storage/get-storage-provider";
import { readStoredFile } from "@/lib/storage/read-file";
import { createCompany } from "@/server/companies/create-company";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { updateTemplate } from "@/server/templates/update-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/convert-docx-to-pdf", () => ({ convertDocxToPdf: async () => ({ kind: "unavailable" }) }));

const GRANTS: [string, PermissionAction][] = [["generation", "READ"], ["generation", "CREATE"], ["generation", "UPDATE"], ["templates", "READ"], ["templates", "UPDATE"], ["companies", "READ"], ["companies", "CREATE"]];
const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml"';
const created: string[] = [];
afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
});

async function setup(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "ZZ UX TEST Preparer" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const company = await createCompany(ctx, { uen: "2026" + String(Math.floor(Math.random() * 1e5)).padStart(5, "0") + "k", name: "ZZ UX TEST Holdings Pte Ltd" });
  await db.companyOfficer.create({ data: { workspaceId: ws.id, companyId: company.id, role: "DIRECTOR", name: "ZZ UX TEST Director", isCurrent: true } });
  return { ws, user, ctx, company };
}
type Tenant = Awaited<ReturnType<typeof setup>>;

const control = (tag: string, props = "") => '<w:sdt><w:sdtPr><w:tag w:val="' + tag + '"/><w:id w:val="1"/>' + props + "</w:sdtPr><w:sdtContent><w:r><w:t>{{" + tag + "}}</w:t></w:r></w:sdtContent></w:sdt>";
const text = (value: string) => '<w:r><w:t xml:space="preserve">' + value + "</w:t></w:r>";

async function wordTemplate(t: Tenant, body: string, placeholders: object[]) {
  const zip = new JSZip();
  zip.file("word/document.xml", '<?xml version="1.0"?><w:document ' + NS + "><w:body>" + body + "</w:body></w:document>");
  const bytes = await zip.generateAsync({ type: "uint8array" });
  const key = t.ws.id + "/templates/oakdoc/typed-" + createHash("sha256").update(bytes).digest("hex").slice(0, 12) + ".docx";
  await getStorageProvider().put(key, bytes);
  const oakDoc = { sha256: createHash("sha256").update(bytes).digest("hex"), fileName: "Typed.docx", fileSize: bytes.byteLength, storageKey: key, schemaVersion: 1, fieldTags: [...body.matchAll(/<w:tag w:val="(custom\.[a-z_]+)"/g)].map((match) => match[1]) };
  return db.documentTemplate.create({
    data: { workspaceId: t.ws.id, name: "ZZ UX TEST Typed", content: "<p>x</p>", contentJson: { oakDoc, oakDocPartials: [] }, placeholders, category: "LETTER", createdById: t.user.id },
  });
}

async function printed(t: Tenant, templateId: string, masterValues: Record<string, string>, personAnswers = {}, people?: Record<string, Record<string, string[]>>) {
  const started = await startGenerationBatch(t.ctx, { templateIds: [templateId], companyIds: [t.company.id], masterValues, personAnswers, people });
  const item = started.items[0]!;
  const result = await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId });
  expect(result.message).toBe("");
  const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
  const xml = await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId!)).bytes)).file("word/document.xml")!.async("string");
  return xml.replace(/<[^>]+>/g, "");
}

describe("typed values in generated documents (integration)", () => {
  it("prints dates, times and amounts by type, with one S$ for a person's amount", async () => {
    const t = await setup("typed-print");
    const officer = await db.companyOfficer.findFirstOrThrow({ where: { workspaceId: t.ws.id } });
    const section =
      '<w:sdt><w:sdtPr><w:tag w:val="repeat.directors"/><w:id w:val="2"/><w15:repeatingSection/></w:sdtPr><w:sdtContent><w:sdt><w:sdtPr><w:id w:val="3"/><w15:repeatingSectionItem/></w:sdtPr><w:sdtContent><w:p>' +
      text("paid S$") + control("item.paid") + "</w:p></w:sdtContent></w:sdt></w:sdtContent></w:sdt>";
    const body =
      "<w:p>" + text("on ") + control("custom.agm_date") + text(" month ") + control("custom.application_date", '<w:date><w:dateFormat w:val="MMMM, yyyy"/></w:date>') +
      text(" at ") + control("custom.agm_time") + text(" price S$") + control("custom.issue_price") + "</w:p>" + section;
    const template = await wordTemplate(t, body, [
      { key: "custom.agm_date", type: "date" },
      { key: "custom.application_date", type: "date" },
      { key: "item.paid", fieldKind: "personField", repeaterTag: "repeat.directors", label: "Amount paid (S$)", type: "currency" },
    ]);
    const key = "officer:" + officer.id;
    const out = await printed(
      t,
      template.id,
      { "custom.agm_date": "2026-12-01", "custom.application_date": "2027-03-15", "custom.agm_time": "14:30", "custom.issue_price": "1000" },
      { [t.company.id]: { "repeat.directors": { [key]: { paid: "S$3500" } } } },
      { [t.company.id]: { "repeat.directors": [key] } },
    );
    expect(out).toContain("on 1 Dec 2026");
    expect(out).toContain("month March, 2027");
    expect(out).toContain("at 2:30 pm");
    expect(out).toContain("price S$1,000.00");
    expect(out).toContain("paid S$3,500.00");
    expect(out).not.toContain("S$S$");
  });

  it("refuses a value that does not suit a stored type, and lets a guessed one through", async () => {
    const t = await setup("typed-refuse");
    const body = "<w:p>" + control("custom.agm_date") + control("custom.directors_fee") + "</w:p>";
    const template = await wordTemplate(t, body, [{ key: "custom.agm_date", type: "date" }]);
    await expect(
      startGenerationBatch(t.ctx, { templateIds: [template.id], companyIds: [t.company.id], masterValues: { "custom.agm_date": "next Friday" } }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await printed(t, template.id, { "custom.agm_date": "", "custom.directors_fee": "waived" })).toContain("waived");
  });

  it("prints a value by the type any template of the batch sets, in every document", async () => {
    const t = await setup("typed-batch");
    const paragraph = { type: "paragraph", content: [{ type: "text", text: "{{custom.meeting_on}}" }] };
    const appMade = (name: string, placeholders: object[]) =>
      db.documentTemplate.create({ data: { workspaceId: t.ws.id, name, content: "<p>{{custom.meeting_on}}</p>", contentJson: { type: "doc", content: [paragraph] }, placeholders, createdById: t.user.id } });
    const templates = [
      await appMade("ZZ UX TEST Typed one", [{ key: "custom.meeting_on", valueType: "date" }]),
      await appMade("ZZ UX TEST Untyped two", []),
      await wordTemplate(t, "<w:p>" + control("custom.meeting_on") + "</w:p>", []),
    ];
    const started = await startGenerationBatch(t.ctx, { templateIds: templates.map((row) => row.id), companyIds: [t.company.id], masterValues: { "custom.meeting_on": "2027-03-15" } });
    for (const item of started.items) {
      expect((await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId })).message).toBe("");
      const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
      const out = doc.docxFileId
        ? (await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId)).bytes)).file("word/document.xml")!.async("string"))
        : doc.content;
      expect(out).toContain("15 Mar 2027");
      expect(out).not.toContain("2027-03-15");
    }
  });

  it("takes a value's type from the templates that use it, not a guess by one that does not", async () => {
    const t = await setup("typed-unused");
    const other = await wordTemplate(t, "<w:p>" + control("custom.venue") + "</w:p>", []);
    // An amount only because its label says so.
    const user = await wordTemplate(t, "<w:p>" + text("levy ") + control("custom.levy") + "</w:p>", [{ key: "custom.levy", label: "Levy (S$)" }]);
    const started = await startGenerationBatch(t.ctx, { templateIds: [other.id, user.id], companyIds: [t.company.id], masterValues: { "custom.levy": "1000", "custom.venue": "Hall" } });
    const item = started.items[1]!;
    expect((await renderBatchItem(t.ctx, { batchId: started.batchId, itemId: item.itemId })).message).toBe("");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: item.documentId } });
    const xml = await (await JSZip.loadAsync((await readStoredFile(t.ctx, doc.docxFileId!)).bytes)).file("word/document.xml")!.async("string");
    expect(xml.replace(/<[^>]+>/g, "")).toContain("levy 1,000.00");
  });

  it("prints a stored number as typed", async () => {
    const t = await setup("typed-year");
    const template = await wordTemplate(t, "<w:p>" + text("year ") + control("custom.financial_year") + "</w:p>", [{ key: "custom.financial_year", type: "number" }]);
    expect(await printed(t, template.id, { "custom.financial_year": "2026" })).toContain("year 2026");
  });

  it("keeps the types set on the Field types card when the template text is saved again", async () => {
    const t = await setup("typed-save");
    const template = await db.documentTemplate.create({
      data: { workspaceId: t.ws.id, name: "ZZ UX TEST App made", content: "", placeholders: [{ type: "field", key: "custom.venue", valueType: "choice", options: ["Hall", "Room"] }], createdById: t.user.id },
    });
    const doc = { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "{{custom.venue}}" }] }] };
    await updateTemplate(t.ctx, template.id, { name: "ZZ UX TEST App made", category: "LETTER", pageSize: "A4", contentJson: doc });
    const saved = await db.documentTemplate.findUniqueOrThrow({ where: { id: template.id } });
    expect(saved.placeholders).toEqual([{ type: "field", key: "custom.venue", valueType: "choice", options: ["Hall", "Room"] }]);
  });
});
