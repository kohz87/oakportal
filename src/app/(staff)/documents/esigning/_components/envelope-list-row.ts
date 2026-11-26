import type { listEnvelopes } from "@/server/esigning/list-envelopes";

export type EnvelopeListRow = Awaited<ReturnType<typeof listEnvelopes>>["rows"][number];

// The signing progress of an envelope, for example "2 of 3 signed". With no signers yet it says so.
export function signedText(row: Pick<EnvelopeListRow, "signedCount" | "signerCount">): string {
  if (row.signerCount === 0) return "No signers yet";
  return row.signedCount + " of " + row.signerCount + " signed";
}
