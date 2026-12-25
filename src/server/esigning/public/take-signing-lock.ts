import type { ScopedTx } from "@/lib/db/scoped-types";

// The signing lock of one envelope, held until the transaction ends. Signing, saving answers, declining, voiding and correcting a signer's email take it
// first, so each of them reads what the one before it left behind.
export async function takeSigningLock(tx: ScopedTx, envelopeId: string): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${envelopeId}))`;
}
