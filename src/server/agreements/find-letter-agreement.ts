import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";

// The draft agreement whose letter a document is, or null. canOpen: this person may see the agreement.
export async function findLetterAgreement(ctx: Ctx, documentId: string): Promise<{ id: string; canOpen: boolean } | null> {
  const agreement = await getScopedDb(ctx).serviceAgreement.findFirst({ where: { generatedDocumentId: documentId, status: "DRAFT" }, select: { id: true } });
  return agreement && { id: agreement.id, canOpen: await hasPermission(ctx, "billing", "read") };
}
