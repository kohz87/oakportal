import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadLiveDocument } from "./load-live-document";
import { setDocumentCommentStatusSchema } from "./schemas";
import { assertPersonWrite } from "@/server/vault/assert-person-write";

// Resolves a comment or reopens it. Resolving records who did it and when.
export async function setDocumentCommentStatus(ctx: Ctx, input: unknown) {
  const { documentId, commentId, status } = parseOrThrow(setDocumentCommentStatusSchema, input);
  await requirePermission(ctx, "generation", "update");
  assertPersonWrite(ctx);
  await loadLiveDocument(ctx, documentId);
  const db = getScopedDb(ctx);
  const comment = await db.documentComment.findFirst({ where: { id: commentId, documentId, deletedAt: null } });
  if (!comment) throw new NotFoundError("Comment not found.");
  const resolving = status === "RESOLVED";
  await db.$transaction(async (tx) => {
    await tx.documentComment.update({
      where: { id: commentId },
      data: {
        status,
        resolvedById: resolving ? ctx.userId : null,
        resolvedAt: resolving ? new Date() : null,
      },
    });
    await writeAudit(tx, ctx, {
      action: resolving ? "DOCUMENT_COMMENT_RESOLVED" : "DOCUMENT_COMMENT_REOPENED",
      resource: "generation",
      resourceId: documentId,
      summary: (resolving ? "Resolved" : "Reopened") + " a comment on a generated document",
    });
  });
  return { commentId };
}

