import type { ScopedTx } from "@/lib/db/scoped-types";
import { cancelGeneratedDocumentFilings } from "@/server/sharepoint/filing/cancel-generated-document-filings";

// Saving a draft changes what the letter must say, so a finalised letter goes back to DRAFT and the next send renders it
// again. (A voided, declined or expired envelope leaves the letter finalised with the old terms.) A draft letter is left alone.
// A SharePoint filing of the old letter that has not started is closed with it. Returns how many filings were closed, or null when the letter was not unlocked.
export async function revertLetterToDraft(tx: ScopedTx, workspaceId: string, generatedDocumentId: string): Promise<number | null> {
  const result = await tx.generatedDocument.updateMany({
    where: { id: generatedDocumentId, status: "FINALIZED" },
    data: { status: "DRAFT", unfinalizedAt: new Date(), revision: { increment: 1 } },
  });
  if (result.count !== 1) return null;
  return cancelGeneratedDocumentFilings(tx, workspaceId, generatedDocumentId);
}
