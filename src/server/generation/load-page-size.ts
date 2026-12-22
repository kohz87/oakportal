import type { DocumentPageSize } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The page size a document prints on: its own, copied from the template when it was made. A document from before that copy existed has
// none and follows its template as it always did; without a template it is A4.
export async function loadPageSize(ctx: Ctx, doc: { templateId: string | null; pageSize: DocumentPageSize | null }): Promise<DocumentPageSize> {
  if (doc.pageSize) return doc.pageSize;
  const template = doc.templateId ? await getScopedDb(ctx).documentTemplate.findFirst({ where: { id: doc.templateId }, select: { pageSize: true } }) : null;
  return template?.pageSize ?? "A4";
}
