import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { assertRecipientLinks } from "./assert-recipient-links";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { personUserId } from "./person-user-id";
import { setEnvelopeRecipientsSchema } from "./schemas";
import { writeEnvelopeRecipients } from "./write-envelope-recipients";

// Replaces the signers and CC of a draft. Recipients left out are removed, and only their fields go with them.
// A recipient with events, email deliveries or field values is never deleted: it is kept with removedAt set (see
// retireRecipients) and left out of every view. A new signer gets the boxes of their signature blocks (placedFieldIds).
// signerKeys: the keys the documents have for the recipients, in their order, from whoever read them there (planSigners); they are kept with the envelope (keepSignerKeys).
export async function setEnvelopeRecipients(
  ctx: Ctx,
  input: unknown,
  signerKeys: readonly (readonly string[])[] = [],
): Promise<{ recipients: { id: string; name: string }[]; placedFieldIds: string[] }> {
  const data = parseOrThrow(setEnvelopeRecipientsSchema, input);
  if (!agentActPasses(ctx, "prepare_envelope")) personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  await assertRecipientLinks(ctx, envelope.id, data.recipients);

  return scoped.$transaction((tx) => writeEnvelopeRecipients(tx, ctx, envelope, data, signerKeys));
}
