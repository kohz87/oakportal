import { SIGNER_COLOURS } from "./signer-colours";

// The colour of the signer at this position. Colours repeat after six signers.
export function signerColour(index: number): string {
  const safe = Math.max(0, index);
  return SIGNER_COLOURS[safe % SIGNER_COLOURS.length];
}
