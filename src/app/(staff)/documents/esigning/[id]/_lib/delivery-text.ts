import type { EnvelopeView } from "./envelope-types";
import { notEmailedIds } from "./not-emailed-ids";
import { withoutEmailIds } from "./without-email-ids";

// How an envelope goes out, in words. sendsBy: how a link reaches a signer from here now (shownDeliveryMethod). One that is over says by its trail whether anybody was emailed.
export function deliveryText(envelope: Pick<EnvelopeView, "deliveryMethod" | "status" | "recipients" | "events">, sendsBy: string): string {
  if (envelope.deliveryMethod !== "EMAIL") return "Manual link";
  if (sendsBy !== "EMAIL") return "Links you send yourself";
  if (envelope.status === "SENT" || envelope.status === "IN_PROGRESS") return "Email";
  const asked = envelope.recipients.filter(({ type, status }) => type === "SIGNER" && status !== "QUEUED");
  const missed = new Set([...notEmailedIds(envelope.events), ...withoutEmailIds(envelope, false)]);
  return asked.length > 0 && asked.every(({ id }) => missed.has(id)) ? "Links you send yourself" : "Email";
}
