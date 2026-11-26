import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { newId } from "@/lib/ids/new-id";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLiveDocument } from "./load-live-document";
import { addDocumentCommentSchema } from "./schemas";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

// Adds an open comment to a generated document.
export async function addDocumentComment(ctx: Ctx, input: unknown) {
  const { documentId, content } = parseOrThrow(addDocumentCommentSchema, input);
  await requirePermission(ctx, "generation", "create");
  assertPersonWrite(ctx);
  const userId = ctx.userId;
  if (!userId) throw new PermissionError("Sign in to comment.");
  await loadLiveDocument(ctx, documentId);
  const workspaceId = ctx.workspaceId;
  return getScopedDb(ctx).$transaction(async (tx) => {
    const comment = await tx.documentComment.create({
      data: { id: newId(), workspaceId, documentId, userId, content, status: "OPEN", ipAddress: ctx.ip ?? null },
    });
    await writeAudit(tx, ctx, {
      action: "DOCUMENT_COMMENT_ADDED",
      resource: "generation",
      resourceId: documentId,
      summary: "Commented on a generated document",
    });
    return { commentId: comment.id };
  });
}

