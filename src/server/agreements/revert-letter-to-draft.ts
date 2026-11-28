import type { ScopedTx } from "@/lib/db/scoped-types";

// Saving a draft changes what the letter must say, so a finalised letter goes back to DRAFT and the next send renders it
// again. (A voided, declined or expired envelope leaves the letter finalised with the old terms.) A draft letter is left alone.
// Returns true when the letter was unlocked.
export async function revertLetterToDraft(tx: ScopedTx, generatedDocumentId: string): Promise<boolean> {
  const result = await tx.generatedDocument.updateMany({
    where: { id: generatedDocumentId, status: "FINALIZED" },
    data: { status: "DRAFT", unfinalizedAt: new Date(), revision: { increment: 1 } },
  });
  return result.count === 1;
}
