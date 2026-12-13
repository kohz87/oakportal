import type { ScopedTx } from "@/lib/db/scoped-types";
import { DRAFT_VALUE_WHERE } from "./draft-value-where";

// Deletes the draft value rows of one recipient, or of every recipient of an envelope who has not signed, inside the
// caller's transaction. Returns the distinct picture files they pointed at, for the caller to discard after commit.
// Rows of SIGNED recipients are never touched.
export async function takeDrafts(tx: ScopedTx, scope: { recipientId: string } | { envelopeId: string }): Promise<string[]> {
  const where =
    "recipientId" in scope
      ? { recipientId: scope.recipientId, ...DRAFT_VALUE_WHERE }
      : { recipient: { envelopeId: scope.envelopeId, status: { not: "SIGNED" as const } } };
  const rows = await tx.esigningDocumentFieldValue.findMany({ where, select: { id: true, signatureFileId: true } });
  if (rows.length === 0) return [];
  await tx.esigningDocumentFieldValue.deleteMany({ where: { id: { in: rows.map((row) => row.id) } } });
  return [...new Set(rows.map((row) => row.signatureFileId).filter((id): id is string => id !== null))];
}
