import type { Ctx } from "@/lib/ctx/types";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { draftsWithoutSigners } from "@/server/esigning/drafts-without-signers";
import { loadDraftCc } from "@/server/esigning/load-draft-cc";
import { setEnvelopeRecipientsSchema } from "@/server/esigning/schemas";
import { writeEnvelopeRecipients } from "@/server/esigning/write-envelope-recipients";
import type { LetterSigner } from "./plan-letter-signers";

// Gives the draft envelope that holds an agreement's letter the letter's signers, unless it has signers already. Runs in the caller's transaction, which holds the letter.
export async function giveLetterSigners(tx: ScopedTx, ctx: Ctx, envelopeId: string, letterId: string, signers: readonly LetterSigner[]): Promise<void> {
  if ((await draftsWithoutSigners(tx, [envelopeId])).length === 0) return;
  const envelope = await tx.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { id: true, title: true, deliveryMethod: true } });
  const held = await tx.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId, generatedDocumentId: letterId }, select: { id: true } });
  const data = parseOrThrow(setEnvelopeRecipientsSchema, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [
      ...signers.map(({ name, email, role, contactId, officerId }) => ({ name, email, role, address: null, contactId, officerId, type: "SIGNER", group: null, order: null, requiresAccessCode: false, documentIds: [held.id] })),
      // The list replaces every recipient, so the CC copies the draft started with are passed on.
      ...(await loadDraftCc(ctx, envelopeId, tx)),
    ],
  });
  await writeEnvelopeRecipients(tx, ctx, envelope, data, signers.map(({ keys }) => keys));
}
