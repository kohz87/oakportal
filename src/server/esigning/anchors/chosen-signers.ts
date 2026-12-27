import { isRecord } from "@/lib/db/is-record";

/** Under this name an envelope's metadata has who a person chose for a line of a signature block, by the envelope's document and the line's key (chosenLine). */
export const CHOSEN_SIGNERS = "chosenSigners";

// The lines of signature blocks somebody said who signs, each with that signer's id. It holds for as long as that signer has the line.
export function chosenSigners(metadata: unknown): Record<string, unknown> {
  const chosen = isRecord(metadata) ? metadata[CHOSEN_SIGNERS] : null;
  return isRecord(chosen) ? chosen : {};
}
