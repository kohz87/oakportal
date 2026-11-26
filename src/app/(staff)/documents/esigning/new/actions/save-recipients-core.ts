import type { Ctx } from "@/lib/ctx/types";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { signingOrderInput } from "../_lib/signing-order-input";
import type { z } from "zod";
import type { recipientsPayloadSchema } from "../_lib/wizard-schemas";

type RecipientsPayload = z.infer<typeof recipientsPayloadSchema>;

// Writes the signers and CC copies of a draft. Ids that start with "new-" are created; others are updated.
export async function saveRecipientsCore(ctx: Ctx, payload: RecipientsPayload): Promise<{ id: string; name: string }[]> {
  const saved = await setEnvelopeRecipients(ctx, {
    envelopeId: payload.envelopeId,
    signingOrder: signingOrderInput(payload.signingOrder),
    recipients: payload.recipients.map((recipient) => ({
      id: recipient.id.startsWith("new-") ? undefined : recipient.id,
      type: recipient.type,
      name: recipient.name,
      email: recipient.email || undefined,
      role: recipient.role || undefined,
      address: recipient.address || undefined,
      contactId: recipient.contactId ?? undefined,
      officerId: recipient.officerId ?? undefined,
      group: recipient.type === "SIGNER" ? recipient.group : undefined,
      order: recipient.order,
      requiresAccessCode: recipient.requiresAccessCode,
      documentIds: recipient.documentIds,
    })),
  });
  return saved.recipients;
}
