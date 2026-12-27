import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { liveFieldNames } from "@/lib/live-doc/live-field-names";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { isBlankHtml } from "@/lib/templates/is-blank-html";
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { loadUserNames } from "@/lib/workspace/load-user-names";
import { findPdfFileId } from "./find-pdf-file-id";
import { findSignedAt } from "./find-signed-at";
import { findSignedEnvelope } from "./find-signed-envelope";
import { isWordDocument } from "./is-word-document";
import { loadLeftBlank } from "./load-left-blank";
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
  const signed = await findSignedEnvelope(ctx, doc);
  const pdfFileId = await findPdfFileId(ctx, doc, signed);
  // A document made from a Word template has no text of its own: its Word file (and PDF, when LibreOffice made one) is the document.
  const fromWordTemplate = isOakDocTemplate(doc.contentJson);
  // Imported Word documents are Word files too, though one with no stored PDF can still be previewed from its text.
  const wordFile = isWordDocument(doc);
  const blankTags = await loadLeftBlank(ctx, documentId);
  const metadata = doc.metadata && typeof doc.metadata === "object" ? (doc.metadata as Record<string, unknown>) : {};
  return {
    document: {
      id: doc.id,
      title: doc.title,
      status: doc.status,
      revision: doc.revision,
      wordFile,
      // Details of people that are empty and print nothing.
      leftBlank: blankTags,
      leftBlankNames: liveFieldNames(doc.liveState, blankTags),
      hasPdf: pdfFileId !== null || (!fromWordTemplate && !isBlankHtml(doc.content)),
      signedPdf: pdfFileId !== null && pdfFileId === signed?.signedFileId,
      // True when no PDF was stored, so the preview is printed from the text each time it is opened.
      printedOnDemand: pdfFileId === null && !fromWordTemplate && !isBlankHtml(doc.content),
      companyId: doc.companyId,
      companyName: company?.name ?? "",
      companyUen: company?.uen ?? "",
      templateName: doc.templateNameNote ?? template?.name ?? "",
      createdByName: names.get(doc.createdById) ?? "",
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
      finalizedAt: doc.finalizedAt,
      finalizedByName: doc.finalizedById ? (names.get(doc.finalizedById) ?? "") : "",
      unfinalizedAt: doc.unfinalizedAt,
      // When the last signer finished, from the e-signing record.
      signedAt: await findSignedAt(ctx, doc, signed),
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

