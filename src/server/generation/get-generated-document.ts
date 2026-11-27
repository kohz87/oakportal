import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { loadLiveDocument } from "./load-live-document";
import { documentRefSchema } from "./schemas";

// One generated document with its company, template, author names and comments. Content is not returned; the PDF is.
export async function getGeneratedDocument(ctx: Ctx, input: unknown) {
  const { documentId } = parseOrThrow(documentRefSchema, input);
  await requirePermission(ctx, "generation", "read");
  const db = getScopedDb(ctx);
  const doc = await loadLiveDocument(ctx, documentId);
  const [company, template, comments] = await Promise.all([
    doc.companyId ? db.company.findFirst({ where: { id: doc.companyId }, select: { name: true, uen: true } }) : null,
    doc.templateId ? db.documentTemplate.findFirst({ where: { id: doc.templateId }, select: { name: true } }) : null,
    db.documentComment.findMany({
      where: { documentId, deletedAt: null, hiddenAt: null },
      orderBy: { createdAt: "asc" },
      select: { id: true, content: true, status: true, userId: true, createdAt: true, resolvedAt: true },
    }),
  ]);
  const userIds = [doc.createdById, doc.finalizedById, ...comments.map((comment) => comment.userId)].flatMap((id) =>
    id ? [id] : [],
  );
  const names = await loadUserNames(ctx, userIds);
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  return {
    document: {
      id: doc.id,
      title: doc.title,
      status: doc.status,
      revision: doc.revision,
      hasPdf: doc.pdfFileId !== null,
      companyId: doc.companyId,
      companyName: company?.name ?? "",
      companyUen: company?.uen ?? "",
      templateName: template?.name ?? "",
      createdByName: names.get(doc.createdById) ?? "",
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      finalizedAt: doc.finalizedAt,
      finalizedByName: doc.finalizedById ? (names.get(doc.finalizedById) ?? "") : "",
      unfinalizedAt: doc.unfinalizedAt,
      signedAt: doc.signedAt,
      vaultDocumentId: typeof metadata.vaultDocumentId === "string" ? metadata.vaultDocumentId : null,
    },
    comments: comments.map((comment) => ({
      id: comment.id,
      content: comment.content,
      status: comment.status,
      authorName: comment.userId ? (names.get(comment.userId) ?? "") : "",
      createdAt: comment.createdAt,
      resolvedAt: comment.resolvedAt,
    })),
  };
}

