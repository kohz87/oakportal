import type { Ctx } from "@/lib/ctx/types";
import { ValidationError } from "@/lib/errors";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { appLink } from "../app-link";

// A declined e-signing envelope: who declined, and the reason they gave.
export async function buildDeclinedPayload(ctx: Ctx, envelopeId: string): Promise<TriggerPayload> {
  const envelope = await getEnvelope(ctx, { envelopeId });
  if (envelope.status !== "DECLINED") throw new ValidationError("This envelope has not been declined.");
  const decliner = envelope.recipients.find((recipient) => recipient.declinedAt !== null);
  const details = [
    "Envelope: " + envelope.title,
    "Declined by: " + (decliner?.name ?? "a signer"),
    "Reason: " + (decliner?.declineReason ?? "none given"),
  ];
  if (envelope.companyName) details.push("Company: " + envelope.companyName);
  return {
    ref: envelope.companyName ?? envelope.title,
    title: "Declined envelope",
    recordId: envelopeId,
    link: appLink("/documents/esigning/" + envelopeId),
    details,
  };
}
