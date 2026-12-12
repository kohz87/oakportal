import type { listEnvelopes } from "@/server/esigning/list-envelopes";

type ListedEnvelope = Awaited<ReturnType<typeof listEnvelopes>>["rows"][number];

// A listed envelope with its dates already written as relative text on the server, so the browser never works out "today" itself
// (near midnight in Singapore the two could differ and the page would not match what the server sent).
export type EnvelopeListRow = ListedEnvelope & {
  sentText: string;
  createdText: string;
  /** The reference, document count and signers, so envelopes with the same title can be told apart. */
  identity: string;
  followUpLines: string[];
  completedText: string | null;
};

// The signing progress of an envelope, for example "2 of 3 signed". With no signers yet it says so.
export function signedText(row: Pick<EnvelopeListRow, "signedCount" | "signerCount">): string {
  if (row.signerCount === 0) return "No signers yet";
  return row.signedCount + " of " + row.signerCount + " signed";
}
