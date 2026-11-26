import "./load-test-env";
import { afterAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { assertNoMissingPlaceholders } from "@/server/generation/assert-no-missing-placeholders";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { personCtx } from "./helpers/person-ctx";

vi.mock("@/lib/pdf/html-to-pdf", () => ({ htmlToPdf: vi.fn(async () => new Uint8Array([37, 80, 68, 70])) }));

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "UPDATE"],
];

async function tenant(status: "DRAFT" | "FINALIZED" = "DRAFT") {
  const ws = await makeWorkspace("gen-edit");
  created.push(ws.id);
  const role = await makeRole(ws.id, GRANTS);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const content = "<!doctype html><html><body><main><p>Resolution for Kopi Lane Holdings</p></main></body></html>";
  const doc = await db.generatedDocument.create({
    data: { workspaceId: ws.id, title: "Resolution_Kopi Lane Holdings", content, status, createdById: user.id },
  });
  return { ws, ctx, doc, user };
}

describe("editing a generated document", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("opens the body, saves sanitised HTML, prints the PDF, bumps the revision and audits", async () => {
    const { ctx, doc } = await tenant();
    const opened = await getEditableDocument(ctx, { documentId: doc.id });
    expect(opened.html).toContain("Resolution for Kopi Lane Holdings");
    expect(opened.html).not.toContain("<main>");
    const saved = await updateDocumentContent(ctx, {
      documentId: doc.id,
      revision: opened.revision,
      html: '<p onclick="x()">Approved by Harbourline Logistics</p><script>bad()</script><table><tr><td>A</td></tr></table>',
    });
    expect(saved.revision).toBe(opened.revision + 1);
    const row = await db.generatedDocument.findFirstOrThrow({ where: { id: doc.id } });
    expect(row.content).toContain("Approved by Harbourline Logistics");
    expect(row.content).toContain('class="tpl-table"');
    expect(row.content).not.toContain("script");
    expect(row.content).not.toContain("onclick");
    expect(row.pdfFileId).not.toBeNull();
    const audits = await db.auditLog.findMany({ where: { workspaceId: ctx.workspaceId, resourceId: doc.id } });
    expect(audits.map((a) => a.action)).toEqual(["DOCUMENT_CONTENT_EDITED"]);
  });

  it("clears the missing-placeholders block once the saved text has no {{tokens}} left", async () => {
    const { ws, ctx, doc, user } = await tenant();
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Notice of AGM", content: "", placeholders: ["company.name"], createdById: user.id },
    });
    const batch = await db.documentGenerationBatch.create({ data: { workspaceId: ws.id, createdById: user.id } });
    await db.documentGenerationBatchItem.create({
      data: {
        workspaceId: ws.id,
        batchId: batch.id,
        templateId: template.id,
        generatedDocumentId: doc.id,
        templateVersion: 1,
        displayOrder: 0,
        validationDiagnostics: { missing: ["company.name"] },
      },
    });
    await expect(assertNoMissingPlaceholders(ctx, doc.id)).rejects.toBeInstanceOf(ConflictError);
    const partial = await updateDocumentContent(ctx, { documentId: doc.id, revision: 0, html: "<p>Notice for {{company.name}}</p>" });
    await expect(assertNoMissingPlaceholders(ctx, doc.id)).rejects.toBeInstanceOf(ConflictError);
    await updateDocumentContent(ctx, { documentId: doc.id, revision: partial.revision, html: "<p>Notice for Kopi Lane Holdings</p>" });
    await expect(assertNoMissingPlaceholders(ctx, doc.id)).resolves.toBeUndefined();
  });

  it("refuses a stale revision, an empty body, a finalised document and an agent", async () => {
    const { ctx, doc } = await tenant();
    await expect(updateDocumentContent(ctx, { documentId: doc.id, revision: 5, html: "<p>x</p>" })).rejects.toBeInstanceOf(ConflictError);
    await expect(updateDocumentContent(ctx, { documentId: doc.id, revision: 0, html: "<p> </p>" })).rejects.toBeInstanceOf(ValidationError);
    await expect(updateDocumentContent({ ...ctx, actor: "agent" }, { documentId: doc.id, revision: 0, html: "<p>x</p>" })).rejects.toBeInstanceOf(PermissionError);
    const locked = await tenant("FINALIZED");
    await expect(updateDocumentContent(locked.ctx, { documentId: locked.doc.id, revision: 0, html: "<p>x</p>" })).rejects.toBeInstanceOf(ConflictError);
  });
});
