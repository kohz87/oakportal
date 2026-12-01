import type { ScopedTx } from "@/lib/db/scoped-types";
import { ValidationError } from "@/lib/errors";

// A generated document linked as a stage outcome must be live (not removed, not archived) in this workspace and, when the task has a
// company, be that company's. The message is bound to the record field, so a form shows it under that field.
export async function ensureGeneratedDocumentForTask(tx: ScopedTx, documentId: string, taskCompanyId: string | null): Promise<void> {
  const doc = await tx.generatedDocument.findFirst({ where: { id: documentId, deletedAt: null, status: { not: "ARCHIVED" } }, select: { companyId: true } });
  if (!doc) throw new ValidationError("No live generated document has that ID.", { recordId: ["No live generated document has that ID."] });
  if (taskCompanyId && doc.companyId !== taskCompanyId) {
    throw new ValidationError("That document belongs to another company.", { recordId: ["Choose one of this company's generated documents."] });
  }
}
