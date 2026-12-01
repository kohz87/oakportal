import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { appLink } from "../app-link";

// A declined e-signing envelope: who declined, and the reason they gave. The envelope is named by its display title (an ID-like title reads as its
// first document with ID numbers masked), so the payload passes the ID-number check that every Score text goes through.
export async function buildDeclinedPayload(ctx: Ctx, envelopeId: string): Promise<TriggerPayload> {
  const envelope = await getEnvelope(ctx, { envelopeId });
  if (envelope.status !== "DECLINED") throw new ValidationError("This envelope has not been declined.");
  const decliner = envelope.recipients.find((recipient) => recipient.declinedAt !== null);
  const details = [
    "Envelope: " + envelope.displayTitle,
    "Declined by: " + (decliner?.name ?? "a signer"),
    "Reason: " + (decliner?.declineReason ?? "none given"),
  ];
  if (envelope.companyName) details.push("Company: " + envelope.companyName);
  return {
    ref: envelope.companyName ?? envelope.displayTitle,
    title: "Declined envelope",
    recordId: envelopeId,
    link: appLink("/documents/esigning/" + envelopeId),
    details,
  };
}
