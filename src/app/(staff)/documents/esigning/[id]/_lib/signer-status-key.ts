import { LIVE_STATUSES } from "@/server/esigning/live-statuses";

export interface SignerStatusInput {
  id: string;
  status: string;
  viewedAt: Date | null;
  /** A stored link staff can still copy. */
  linkAvailable: boolean;
}

// The status a signer's pill shows. "Notified" is kept for a signer who was emailed. One whom no email reached (staff share the link,
// or the mail never left) reads "Link ready" until they open it: only while the envelope is live and the link exists. Without a link
// they are "Waiting", and on an envelope that has stopped "Not signed". How the envelope was set to go out is what counts, not
// whether email works now. Every other status is shown as stored. notEmailed: the signers whose invitation never reached them.
export function signerStatusKey(signer: SignerStatusInput, envelope: { status: string; deliveryMethod: string }, notEmailed: ReadonlySet<string>): string {
  if (signer.status !== "NOTIFIED" || signer.viewedAt) return signer.status;
  if (envelope.deliveryMethod === "EMAIL" && !notEmailed.has(signer.id)) return signer.status;
  if (!(LIVE_STATUSES as readonly string[]).includes(envelope.status)) return "Not signed";
  return signer.linkAvailable ? "Link ready" : "Waiting";
}
