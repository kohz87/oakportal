import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

export interface AgreementDocument {
  id: string;
  title: string;
  status: string;
}

// The documents made for an agreement in Generate documents, newest first: their batch notes which one was chosen for them. Empty for somebody who may not read documents.
export async function listAgreementDocuments(ctx: Ctx, agreementId: string): Promise<AgreementDocument[]> {
  if (!(await hasPermission(ctx, "generation", "read"))) return [];
  const db = getScopedDb(ctx);
  const items = await db.documentGenerationBatchItem.findMany({ where: { status: "GENERATED", configuration: { path: ["agreementId"], equals: agreementId } }, select: { generatedDocumentId: true } });
  if (items.length === 0) return [];
  return db.generatedDocument.findMany({
    where: { id: { in: items.map((item) => item.generatedDocumentId) }, deletedAt: null, status: { not: "ARCHIVED" } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    select: { id: true, title: true, status: true },
  });
}
