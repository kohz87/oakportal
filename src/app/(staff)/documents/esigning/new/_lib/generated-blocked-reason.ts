// Why a generated document cannot be added to an envelope yet, or null when it can. Only a finalised document is fixed,
// so only it can be signed.
export function generatedBlockedReason(status: string): string | null {
  return status === "FINALIZED" ? null : "Finalise this document before sending it for signing.";
}
