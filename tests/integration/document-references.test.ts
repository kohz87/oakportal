import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { newSectionAttrs } from "@/lib/templates/sections/new-section-attrs";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { renderBatchItem } from "@/server/generation/render-batch-item";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { saveLiveDocument } from "@/server/generation/live/save-live-document";
import { restoreDocumentVersion } from "@/server/generation/versions/restore-document-version";
import { createTemplate } from "@/server/templates/create-template";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70, 45])) }));

const GRANTS: [string, PermissionAction][] = [
  ["generation", "CREATE"], ["generation", "READ"], ["generation", "UPDATE"], ["templates", "CREATE"], ["templates", "READ"],
  ["companies", "READ"], ["vault", "CREATE"], ["vault", "READ"],
];
const text = (value: string) => ({ type: "text", text: value });
const section = (id: string, use: "required" | "off", ...content: object[]) => ({
  type: "oakSection",
  attrs: { ...newSectionAttrs(id, "Part " + id, use), numbered: true, pageBreakBefore: id === "b" },
  content: [{ type: "paragraph", content }],
});
const workspaceIds: string[] = [];

// A made document whose first section refers to its second, which is on or off.
async function make(use: "required" | "off") {
  const staff = await makeVaultUser("doc-refs-" + use, GRANTS);
  workspaceIds.push(staff.workspaceId);
  const contentJson = { type: "doc", content: [section("a", "required", text("See clause "), { type: "oakRef", attrs: { sectionId: "b" } }), section("b", use, text("ZZ fees"))] };
  const { value } = await createTemplate(staff.ctx, { name: "ZZ UX TEST references " + use, category: "RESOLUTION", pageSize: "A4", contentJson });
  const { batchId, items } = await startGenerationBatch(staff.ctx, { templateIds: [value.id], companyIds: [staff.company.id], masterValues: {} });
  const { itemId, documentId } = items[0]!;
  const made = await renderBatchItem(staff.ctx, { batchId, itemId });
  expect(made.status).toBe("GENERATED");
  return { ctx: staff.ctx, documentId, message: made.message };
}

describe("references in made documents (integration)", () => {
  afterAll(async () => {
    for (const id of workspaceIds) await deleteTestWorkspace(db, id);
  });

  it("one to a section that is off stops finalising until a person mends the text, and again after restoring the old text", async () => {
    const { ctx, documentId, message } = await make("off");
    const blocked = "1 reference points to a section this document does not have. Edit the marked text before finalising.";
    // Said as soon as the document is made, not only when it is finalised.
    expect(message).toBe(blocked);
    await expect(finaliseGeneratedDocument(ctx, { documentId })).rejects.toThrow(blocked);
    const opened = await getEditableDocument(ctx, { documentId });
    const save = (revision: number, contentJson: unknown) => saveLiveDocument(ctx, { documentId, revision, contentJson, liveState: opened.live!.state });
    const kept = await save(opened.revision, opened.live!.doc);
    await expect(finaliseGeneratedDocument(ctx, { documentId })).rejects.toThrow(blocked);
    await save(kept.revision, JSON.parse(JSON.stringify(opened.live!.doc).replace('{"type":"oakRef","attrs":{"sectionId":"b"}}', '{"type":"text","text":"9"}')));
    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } });
    expect(pageFontOf(stored.content)).toBe("gelasio");
    expect(stored.content).toContain('text-indent:0">1');
    const versions = await db.generatedDocumentVersion.findMany({ where: { documentId }, orderBy: { number: "asc" }, select: { number: true } });
    await restoreDocumentVersion(ctx, { documentId, number: versions[0]!.number, seenVersion: versions.at(-1)!.number });
    await expect(finaliseGeneratedDocument(ctx, { documentId })).rejects.toThrow(blocked);
    await restoreDocumentVersion(ctx, { documentId, number: versions.at(-1)!.number, seenVersion: versions.at(-1)!.number + 1 });
    await finaliseGeneratedDocument(ctx, { documentId });
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: documentId } })).status).toBe("FINALIZED");
  });

  it("one to a section that is there shows its number, and its page break is in the text", async () => {
    const { ctx, documentId, message } = await make("required");
    expect(message).toBe("");
    const { html } = await getEditableDocument(ctx, { documentId });
    expect(html).toContain("See clause 2</p>");
    expect(html.match(/break-before:page/g)).toHaveLength(1);
    await finaliseGeneratedDocument(ctx, { documentId });
  });
});
