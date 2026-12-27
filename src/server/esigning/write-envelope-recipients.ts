import type { z } from "zod";
import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError } from "@/lib/errors";
import { accessModeFor } from "./access-mode-for";
import { keepSignerKeys } from "./anchors/keep-signer-keys";
import { placeAnchoredFields } from "./anchors/place-anchored-fields";
import { placementFor } from "./recipient-placement";
import { retireRecipients } from "./retire-recipients";
import type { setEnvelopeRecipientsSchema } from "./schemas";
import { pickSignerColor } from "./signer-colors";
import { toStoredSigningOrder } from "./signing-order-map";
import { writeEnvelopeEvent } from "./write-envelope-event";

type Parsed = z.output<typeof setEnvelopeRecipientsSchema>;

// Writes the signers and CC of a draft in the caller's transaction, in the place of those it has (setEnvelopeRecipients). The caller has checked the rights, that it is a draft, and what the recipients point to.
export async function writeEnvelopeRecipients(
  tx: ScopedTx,
  ctx: Ctx,
  envelope: { id: string; title: string; deliveryMethod: Parameters<typeof accessModeFor>[0] },
  data: Pick<Parsed, "recipients" | "signingOrder">,
  signerKeys: readonly (readonly string[])[] = [],
): Promise<{ recipients: { id: string; name: string }[]; placedFieldIds: string[] }> {
  const existing = await tx.esigningEnvelopeRecipient.findMany({ where: { envelopeId: envelope.id, removedAt: null }, select: { id: true } });
  const existingIds = new Set(existing.map((row) => row.id));
  const keepIds = data.recipients
    .map((recipient) => recipient.id)
    .filter((id): id is string => id !== undefined && existingIds.has(id));
  const storedOrder = toStoredSigningOrder(data.signingOrder);
  const saved: { id: string; name: string }[] = [];
  const signerIds = new Set<string>();
  try {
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
    const placedFieldIds = await placeAnchoredFields(tx, ctx, envelope.id, { recipientIds: [...signerIds].filter((id) => !existingIds.has(id)) });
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
    return { recipients: saved, placedFieldIds };
  } catch (err) {
    if ((err as { code?: string }).code === "P2002") {
      throw new ConflictError("Two recipients cannot share the same email address. An envelope is sent once to each address, so one of the two would never be asked.");
    }
    throw err;
  }
}
