import type { Ctx } from "@/lib/ctx/types";
import { isRecord } from "@/lib/db/is-record";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { readPlaceNotes } from "./read-place-notes";
import { envelopeOnlySchema } from "./schemas";
import { suggestSignatureFields } from "./suggest-signature-fields";

// Places the boxes of a draft that waits for its signers (readPlaceNotes), as "Auto-place signature block" does it: once, whatever comes of it, and never when a person has placed one. Null
// when there was nothing to do.
export async function placeWaitingFields(ctx: Ctx, input: unknown): Promise<{ count: number; notice: string } | null> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  assertDraftEnvelope(await loadEnvelope(ctx, envelopeId));
  const db = getScopedDb(ctx);
  const signers = await db.esigningEnvelopeRecipient.count({ where: { envelopeId, type: "SIGNER", removedAt: null } });
  if (signers === 0) return null;
  const { metadata } = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId }, select: { metadata: true } });
  if (!readPlaceNotes(metadata, await db.esigningDocumentFieldDefinition.count({ where: { envelopeId } })).placesWaiting) return null;
  const note = isRecord(metadata) ? (metadata as Record<string, string | boolean>) : {};
  // Taken before the work: of two at the same moment one does it.
  const taken = await db.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT", metadata: { equals: metadata ?? {} } }, data: { metadata: { ...note, placesWaiting: false } } });
  // A box on no signature block is a person's.
  const byGuess = () => db.esigningDocumentFieldDefinition.count({ where: { envelopeId, anchorKey: null } });
  if (taken.count === 0 || (await byGuess()) > 0) return null;
  const placed = await suggestSignatureFields(ctx, { envelopeId });
  if ((await byGuess()) > 0) await db.esigningEnvelope.updateMany({ where: { id: envelopeId, status: "DRAFT" }, data: { metadata: { ...note, placesWaiting: false, placesSuggested: true } } });
  return placed;
}
