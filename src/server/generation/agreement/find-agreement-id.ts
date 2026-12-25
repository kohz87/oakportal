import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { readItemAgreement } from "./read-item-agreement";

// Which agreement a document is made for. chosen: for one that does not exist yet.
export type AgreementOf = { documentId: string; chosen?: string | null };

// The agreement whose letter the document is, else the one chosen for it when it was made. Null when it is made for none. One
// that was chosen and is cancelled since is refused: nothing of it may print.
export async function findAgreementId(ctx: Ctx, { documentId, chosen }: AgreementOf): Promise<string | null> {
  if (chosen) return chosen;
  if (documentId === "") return null;
  const db = getScopedDb(ctx);
  const own = await db.serviceAgreement.findFirst({ where: { generatedDocumentId: documentId }, select: { id: true } });
  if (own) return own.id;
  const item = await db.documentGenerationBatchItem.findFirst({ where: { generatedDocumentId: documentId }, orderBy: { createdAt: "desc" }, select: { configuration: true } });
  const picked = readItemAgreement(item?.configuration);
  const now = picked ? await db.serviceAgreement.findFirst({ where: { id: picked }, select: { status: true } }) : null;
  if (now?.status === "CANCELLED") throw new ValidationError("The agreement chosen for this document was cancelled. Generate the document again and choose another.");
  return picked;
}
