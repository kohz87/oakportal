import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The facts of one finalised document for the DOCUMENT_FINALISED trigger: "document.id", "document.templateIds" and "document.companyId".
// Null when the document is gone (or in the recycle bin), so the event is skipped with a plain reason.
export async function loadDocumentFacts(ctx: Ctx, documentId: string): Promise<{ facts: Record<string, unknown> } | null> {
  const document = await getScopedDb(ctx).generatedDocument.findFirst({
    where: { id: documentId, deletedAt: null },
    select: { id: true, templateId: true, companyId: true },
  });
  if (!document) return null;
  return {
    facts: {
      "document.id": document.id,
      "document.templateIds": document.templateId ? [document.templateId] : [],
      "document.companyId": document.companyId,
    },
  };
}
