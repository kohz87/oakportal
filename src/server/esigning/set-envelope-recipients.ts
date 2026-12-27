import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { accessModeFor } from "./access-mode-for";
import { placeAnchoredFields } from "./anchors/place-anchored-fields";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { assertRecipientLinks } from "./assert-recipient-links";
import { loadEnvelope } from "./load-envelope";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { keepSignerKeys } from "./anchors/keep-signer-keys";
import { personUserId } from "./person-user-id";
import { retireRecipients } from "./retire-recipients";
import { placementFor } from "./recipient-placement";
import { setEnvelopeRecipientsSchema } from "./schemas";
import { toStoredSigningOrder } from "./signing-order-map";
import { pickSignerColor } from "./signer-colors";
import { writeEnvelopeEvent } from "./write-envelope-event";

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

  const existing = await scoped.esigningEnvelopeRecipient.findMany({ where: { envelopeId: envelope.id, removedAt: null }, select: { id: true } });
  const existingIds = new Set(existing.map((row) => row.id));
  const keepIds = data.recipients
    .map((recipient) => recipient.id)
    .filter((id): id is string => id !== undefined && existingIds.has(id));
  const storedOrder = toStoredSigningOrder(data.signingOrder);
  const saved: { id: string; name: string }[] = [];
  const signerIds = new Set<string>();
  let placedFieldIds: string[] = [];

  try {
    await scoped.$transaction(async (tx) => {
      await retireRecipients(tx, ctx, envelope.id, keepIds);
      let signerStep = 0;
      for (const [index, recipient] of data.recipients.entries()) {
        if (recipient.type === "SIGNER") signerStep += 1;
        const placement = placementFor(storedOrder, recipient, signerStep);
        const fields = {
          name: recipient.name,
          email: recipient.email,
          role: recipient.role,
          address: recipient.address,
          contactId: recipient.contactId,
          officerId: recipient.officerId,
          type: recipient.type,
          requiresAccessCode: recipient.requiresAccessCode,
          signingOrder: placement.signingOrder,
          signingGroup: placement.signingGroup,
          accessMode: accessModeFor(envelope.deliveryMethod, recipient.requiresAccessCode),
          colorTag: pickSignerColor(index),
        };
        const row = recipient.id && existingIds.has(recipient.id)
          ? await tx.esigningEnvelopeRecipient.update({ where: { id: recipient.id }, data: fields, select: { id: true } })
          : await tx.esigningEnvelopeRecipient.create({
              data: { ...fields, workspaceId: ctx.workspaceId, envelopeId: envelope.id },
              select: { id: true },
            });
        // A signer with fields signs the documents that hold them; without fields yet, the documents given (an agent or agreement draft).
        let documentIds: string[] = [];
        if (recipient.type === "SIGNER") {
          signerIds.add(row.id);
          const placed = await tx.esigningDocumentFieldDefinition.findMany({ where: { recipientId: row.id }, select: { documentId: true } });
          documentIds = placed.length > 0 ? [...new Set(placed.map((field) => field.documentId))] : recipient.documentIds;
        }
        await tx.esigningRecipientDocument.deleteMany({ where: { recipientId: row.id } });
        if (documentIds.length > 0) {
          await tx.esigningRecipientDocument.createMany({
            data: documentIds.map((documentId) => ({
              workspaceId: ctx.workspaceId,
              envelopeId: envelope.id,
              recipientId: row.id,
              documentId,
            })),
          });
        }
        saved.push({ id: row.id, name: recipient.name });
      }
      const fieldRows = await tx.esigningDocumentFieldDefinition.findMany({
        where: { envelopeId: envelope.id, values: { none: {} } },
        select: { id: true, recipientId: true },
      });
      const stale = fieldRows.filter((field) => !signerIds.has(field.recipientId)).map((field) => field.id);
      if (stale.length > 0) await tx.esigningDocumentFieldDefinition.deleteMany({ where: { id: { in: stale } } });
      if (signerKeys.length > 0) await keepSignerKeys(tx, envelope.id, saved.map((row, at) => ({ ...row, keys: signerKeys[at] ?? [] })));
      placedFieldIds = await placeAnchoredFields(tx, ctx, envelope.id, { recipientIds: [...signerIds].filter((id) => !existingIds.has(id)) });
      await tx.esigningEnvelope.update({ where: { id: envelope.id }, data: { signingOrder: storedOrder } });
      await writeAudit(tx, ctx, {
        action: "ESIGNING_RECIPIENTS_SET",
        resource: "esigning",
        resourceId: envelope.id,
        summary: "Set " + saved.length + " recipient(s) on " + envelope.title,
      });
      await writeEnvelopeEvent(tx, ctx, {
        envelopeId: envelope.id,
        action: "CORRECTED",
        metadata: { change: "recipients", count: saved.length },
      });
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("Two recipients cannot share the same email address. An envelope is sent once to each address, so one of the two would never be asked.");
    }
    throw err;
  }
  return { recipients: saved, placedFieldIds };
}
