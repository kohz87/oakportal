import "./load-test-env";
import { beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { ConflictError, NotFoundError, PermissionError, ValidationError } from "@/lib/errors";
import { createCompany } from "@/server/companies/create-company";
import { addDocumentComment } from "@/server/generation/add-document-comment";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { setDocumentCommentStatus } from "@/server/generation/set-document-comment-status";
import { startGenerationBatch } from "@/server/generation/start-generation-batch";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { validateBatchItem } from "@/server/generation/validate-batch-item";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const GENERATOR: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "CREATE"],
  ["generation", "UPDATE"],
  ["templates", "READ"],
  ["companies", "READ"],
  ["companies", "CREATE"],
];

async function tenant(label: string, grants: [string, PermissionAction][] = GENERATOR) {
  const ws = await makeWorkspace(label);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  return { ws, user, ctx: personCtx(user.id, ws.id, role.id) };
}

describe("document generation", () => {
  beforeAll(() => {
    process.env.ENCRYPTION_KEY ??= "cd".repeat(32);
  });

  it("starts a batch, validates missing values, and keeps drafts until finalised", async () => {
    const { ws, user, ctx } = await tenant("gen-batch");
    const company = await createCompany(ctx, { uen: "202699101k", name: "Kopi Lane Holdings Pte Ltd" });
    const template = await db.documentTemplate.create({
      data: {
        workspaceId: ws.id,
        name: "Notice of AGM",
        content: "",
        placeholders: ["company.name", "meeting.venue"],
        createdById: user.id,
      },
    });

    const started = await startGenerationBatch(ctx, {
      templateIds: [template.id],
      companyIds: [company.id],
      masterValues: { "meeting.venue": "" },
    });
    expect(started.items).toHaveLength(1);
    const item = started.items[0];
    expect(item.title).toMatch(/^Notice of AGM - Kopi Lane Holdings - \d{1,2} [A-Z][a-z]{2} \d{4}$/);

    const batch = await db.documentGenerationBatch.findFirstOrThrow({ where: { id: started.batchId } });
    expect(batch.status).toBe("DRAFT");
    const document = await db.generatedDocument.findFirstOrThrow({ where: { id: item.documentId } });
    expect(document.status).toBe("DRAFT");
    expect(document.companyId).toBe(company.id);

    const validation = await validateBatchItem(ctx, { batchId: started.batchId, itemId: item.itemId });
    expect(validation).toEqual({ status: "NEEDS_INPUT", missing: ["meeting.venue"] });

    const list = await listGeneratedDocuments(ctx, { status: "DRAFT", q: "kopi" });
    expect(list.map((row) => row.id)).toContain(item.documentId);

    const view = await getGeneratedDocument(ctx, { documentId: item.documentId });
    expect(view.document.hasPdf).toBe(false);

    await expect(readGeneratedPdf(ctx, { documentId: item.documentId })).rejects.toBeInstanceOf(NotFoundError);
    await expect(finaliseGeneratedDocument(ctx, { documentId: item.documentId })).rejects.toBeInstanceOf(ConflictError);
    await expect(
      unlockGeneratedDocument(ctx, { documentId: item.documentId, reason: "Not finalised yet" }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it("records comments and resolves them with the person who did it", async () => {
    const { ws, user, ctx } = await tenant("gen-comments");
    const company = await createCompany(ctx, { uen: "202699102k", name: "Harbourline Logistics Pte Ltd" });
    const template = await db.documentTemplate.create({
      data: { workspaceId: ws.id, name: "Board Resolution", content: "", placeholders: [], createdById: user.id },
    });
    const started = await startGenerationBatch(ctx, {
      templateIds: [template.id],
      companyIds: [company.id],
      masterValues: {},
    });
    const documentId = started.items[0].documentId;

    const { commentId } = await addDocumentComment(ctx, { documentId, content: "Check the share count" });
    await setDocumentCommentStatus(ctx, { documentId, commentId, status: "RESOLVED" });
    const comment = await db.documentComment.findFirstOrThrow({ where: { id: commentId } });
    expect(comment.status).toBe("RESOLVED");
    expect(comment.resolvedById).toBe(user.id);
    expect(comment.resolvedAt).not.toBeNull();
  });

  it("refuses to start a batch without the generation permission", async () => {
    const { ws, user } = await tenant("gen-denied", [["companies", "READ"]]);
    const denied = personCtx(user.id, ws.id, "missing-role");
    await expect(
      startGenerationBatch(denied, { templateIds: ["t1"], companyIds: ["c1"], masterValues: {} }),
    ).rejects.toBeInstanceOf(PermissionError);
  });

  it("rejects an empty batch with a validation error", async () => {
    const { ctx } = await tenant("gen-empty");
    await expect(startGenerationBatch(ctx, { templateIds: [], companyIds: ["c1"], masterValues: {} })).rejects.toBeInstanceOf(
      ValidationError,
    );
  });
});

