import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { createCompany } from "@/server/companies/create-company";
import { ValidationError } from "@/lib/errors";
import { listGenerationSources } from "@/server/generation/list-generation-sources";
import { listTemplates } from "@/server/templates/list-templates";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "CREATE"],
  ["generation", "UPDATE"],
  ["templates", "READ"],
  ["companies", "READ"],
  ["companies", "CREATE"],
];

const OAK_DOC = { oakDoc: { sha256: "abc", fileName: "Resolution.docx", fileSize: 1000, mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", fieldTags: [], storageKey: "ws/templates/oakdoc/assets/1", schemaVersion: 1 }, oakDocPartials: [] };
const OAK_NOTICE = '<p data-oakdoc-template="true">Word-format template. Open it in Word to edit.</p>';

async function workspace(label: string) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

async function setup(label: string, template: { name: string; content: string; contentJson?: object }, uen: string) {
  const { ws, user, ctx } = await workspace(label);
  const company = await createCompany(ctx, { uen, name: "Kopi Lane Holdings Pte Ltd" });
  const row = await db.documentTemplate.create({
    data: { workspaceId: ws.id, name: template.name, content: template.content, contentJson: template.contentJson, placeholders: [], createdById: user.id },
  });
  const started = await startGenerationBatch(ctx, { templateIds: [row.id], companyIds: [company.id], masterValues: {} });
  const item = started.items[0];
  if (!item) throw new Error("no item");
  return { ctx, batchId: started.batchId, itemId: item.itemId, documentId: item.documentId };
}

describe("generated document text", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("refuses to print a blank page: a template with no text fails with a plain message and stores nothing", async () => {
    const { ctx, batchId, itemId, documentId } = await setup("gd-blank", { name: "Blank resolution", content: "" }, "202699201k");
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toMatch(/no text yet/);
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.pdfFileId).toBeNull();
    expect(doc.content).toBe("");
    const editable = await getEditableDocument(ctx, { documentId });
    expect(editable.html).toBe("");
  });

  it("refuses an Oakcloud Word template whose Word file is missing, up front, stores nothing, and marks it in both lists", async () => {
    const { ws, user, ctx } = await workspace("gd-oakdoc");
    const company = await createCompany(ctx, { uen: "202699203k", name: "Kopi Lane Holdings Pte Ltd" });
    const word = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board resolution (Word)", content: OAK_NOTICE, contentJson: OAK_DOC, placeholders: [], createdById: user.id },
    });
    const plain = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Plain notice", content: "<p>Hello</p>", placeholders: [], createdById: user.id },
    });
    const batches = await db.documentGenerationBatch.count({ where: { workspaceId: ws.id } });
    const docs = await db.generatedDocument.count({ where: { workspaceId: ws.id } });
    const attempt = startGenerationBatch(ctx, { templateIds: [word.id], companyIds: [company.id], masterValues: {} });
    await expect(attempt).rejects.toBeInstanceOf(ValidationError);
    await expect(attempt).rejects.toThrow("The Word file for this template hasn't been imported yet. An administrator can upload it in Setup › Templates, or restore it in Setup › Backup.");
    expect(await db.documentGenerationBatch.count({ where: { workspaceId: ws.id } })).toBe(batches);
    expect(await db.generatedDocument.count({ where: { workspaceId: ws.id } })).toBe(docs);
    expect(await db.storedFile.count({ where: { workspaceId: ws.id } })).toBe(0);
    const sources = await listGenerationSources(ctx);
    expect(sources.templates.find((row) => row.id === word.id)?.wordTemplate).toBe(true);
    expect(sources.templates.find((row) => row.id === word.id)?.wordFileMissing).toBe(true);
    expect(sources.templates.find((row) => row.id === plain.id)?.wordTemplate).toBe(false);
    expect(sources.templates.find((row) => row.id === plain.id)?.wordFileMissing).toBe(false);
    const listed = await listTemplates(ctx, {});
    expect(listed.find((row) => row.id === word.id)?.wordTemplate).toBe(true);
    expect(listed.find((row) => row.id === word.id)?.wordFileMissing).toBe(true);
    expect(listed.find((row) => row.id === plain.id)?.wordTemplate).toBe(false);
    expect(Object.keys(listed[0] ?? {})).not.toContain("contentJson");
  });

  // Regression: a template that was just made stood in Generate documents, though no document can be made from it.
  it("offers no template that is still empty, and a preset that names one says so", async () => {
    const { ws, user, ctx } = await workspace("gd-still-empty");
    const make = (name: string, content: string, contentJson?: object) => db.documentTemplate.create({ data: { workspaceId: ws.id, name, content, contentJson, placeholders: [], createdById: user.id } });
    const [empty, full] = [await make("ZZ New", "<p></p>", { type: "doc", content: [{ type: "paragraph" }] }), await make("ZZ Notice", "<p>ZZ words</p>")];
    const preset = await db.documentTemplatePreset.create({ data: { workspaceId: ws.id, name: "ZZ Both", normalizedName: "zz both", createdById: user.id } });
    await db.documentTemplatePresetItem.createMany({ data: [empty, full].map((one, displayOrder) => ({ workspaceId: ws.id, presetId: preset.id, templateId: one.id, displayOrder })) });
    const sources = await listGenerationSources(ctx);
    expect(sources.templates.map((one) => one.name)).toEqual(["ZZ Notice"]);
    expect(sources.presets[0]!.gone).toEqual([{ id: empty.id, name: "ZZ New", why: "empty" }]);
  });

  it("refuses at render time too when the Word file is missing, and the Word notice is never printed into a document", async () => {
    const { ctx, batchId, itemId, documentId } = await setup("gd-oakdoc-render", { name: "Plain notice", content: "<p>Hello</p>" }, "202699204k");
    // The template is switched to a Word template after the batch was started.
    const item = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { id: itemId } });
    await db.documentTemplate.update({ where: { id: item.templateId }, data: { content: OAK_NOTICE, contentJson: OAK_DOC } });
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toMatch(/Word file for this template hasn't been imported yet/);
    const failed = await db.documentGenerationBatchItem.findFirstOrThrow({ where: { id: itemId } });
    expect(failed.status).toBe("FAILED");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.pdfFileId).toBeNull();
    expect(doc.content).toBe("");
  });

  it("keeps the PDF of the earlier generation for its version when a document is generated again", async () => {
    const { ctx, batchId, itemId, documentId } = await setup("gd-again", { name: "Notice", content: "<p>Resolved by {{company.name}}</p>" }, "202699206k");
    await renderBatchItem(ctx, { batchId, itemId });
    const first = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    await renderBatchItem(ctx, { batchId, itemId });
    const second = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(second.pdfFileId).not.toBe(first.pdfFileId);
    expect(await db.storedFile.findFirst({ where: { id: first.pdfFileId! } })).not.toBeNull();
    expect(await db.storedFile.findFirst({ where: { id: second.pdfFileId! } })).not.toBeNull();
  });

  it("refuses stored HTML that needs repeat blocks, marks the item failed, and stores nothing", async () => {
    const { ctx, batchId, itemId, documentId } = await setup("gd-each", { name: "Officers list", content: "<p>{{#each officers as officer}}</p><p>{{officer.name}}</p><p>{{/each}}</p>" }, "202699205k");
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.status).toBe("FAILED");
    expect(result.message).toMatch(/repeating blocks or shared sections/);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).pdfFileId).toBeNull();
  });

  it("fills a template that only has stored HTML with the company data, and the editor opens it", async () => {
    const { ctx, batchId, itemId, documentId } = await setup(
      "gd-html-only",
      { name: "Board resolution", content: "<p>Resolved by {{company.name}} on {{today}}</p><img src=\"null\">" },
      "202699202k",
    );
    const result = await renderBatchItem(ctx, { batchId, itemId });
    expect(result.message).toBe("");
    expect(result.status).toBe("GENERATED");
    const doc = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(doc.content).toContain("Resolved by Kopi Lane Holdings Pte Ltd on ");
    expect(doc.content).not.toContain("<img");
    expect(doc.pdfFileId).not.toBeNull();
    const editable = await getEditableDocument(ctx, { documentId });
    expect(editable.html).toContain("Kopi Lane Holdings Pte Ltd");
    expect(editable.html).not.toContain("<img");
    expect((await getGeneratedDocument(ctx, { documentId })).document.hasPdf).toBe(true);
  });
});
