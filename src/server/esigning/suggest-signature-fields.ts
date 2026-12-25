import { getAiProvider } from "@/lib/ai/get-ai-provider";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { placeBlocksFirst } from "./anchors/place-blocks-first";
import { askForPlacements } from "./ask-for-placements";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { autoPlaceSignatureFields } from "./auto-place-signature-fields";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import type { FallbackReason } from "./placement-types";
import { placementNotice, type PlacementOutcome } from "./placement-notice";
import { envelopeOnlySchema } from "./schemas";
import { saveSignaturePlacements } from "./save-signature-placements";

// The person's "Auto-place signature block": the documents' own signature blocks first (placeBlocksFirst); for the documents without any, the AI places signatures when an AI connector is in use, else (or on any AI failure)
// the standard placement. Nothing is sent to the AI unless this runs. Check and permission errors are thrown, not turned into a fallback.
export async function suggestSignatureFields(ctx: Ctx, input: unknown): Promise<{ count: number; notice: string }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const blocks = await placeBlocksFirst(ctx, envelope);
  const allDocuments = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: envelope.id },
    select: { id: true, fileName: true, toRead: true },
    orderBy: { sortOrder: "asc" },
  });
  // One that only goes along to be read is signed by nobody: no box is put on it, and its text is not sent.
  const documents = allDocuments.filter((document) => !blocks.documentIds.has(document.id) && document.toRead !== true);
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true, name: true, role: true },
    orderBy: { createdAt: "asc" },
  });
  // What was done on the signature blocks is said before what was done on the other documents.
  const answer = (outcome: PlacementOutcome | null, count = 0) => ({
    count: blocks.count + count,
    notice: [blocks.documentIds.size === 0 ? null : placementNotice({ kind: "BLOCKS", count: blocks.count, unassigned: blocks.unassigned }), outcome && placementNotice(outcome)]
      .filter((line) => line !== null)
      .join(" "),
  });
  // Every document that is signed has signature blocks of its own. When all only go along to be read there is nothing to place, which is said below.
  if (blocks.documentIds.size > 0 && documents.length === 0) return answer(null);
  const signatures = await scoped.esigningDocumentFieldDefinition.findMany({
    where: { envelopeId: envelope.id, type: "SIGNATURE" },
    select: { documentId: true, recipientId: true },
  });

  const allSigned =
    documents.length > 0 &&
    signers.length > 0 &&
    documents.every((document) =>
      signers.every((signer) => signatures.some((field) => field.documentId === document.id && field.recipientId === signer.id)),
    );
  if (allSigned) return answer({ kind: "NOTHING_MISSING" });

  const fallback = async (reason: FallbackReason) => {
    const placed = await autoPlaceSignatureFields(ctx, { envelopeId: envelope.id });
    return answer({ kind: "FALLBACK", reason, count: placed.count }, placed.count);
  };
  // No signers or documents: there is nothing to place or to send.
  if (documents.length === 0 || signers.length === 0) return answer({ kind: "NOTHING_TO_PLACE" });

  // Checked before any file is read or any text leaves the server.
  try {
    await getAiProvider(ctx);
  } catch (err) {
    const code = err instanceof AppError ? err.code : "";
    return fallback(code === "AI_NOT_SET_UP" ? "NOT_SET_UP" : code === "AI_NEEDS_DEFAULT" ? "NEEDS_DEFAULT" : "FAILED");
  }

  const asked = await askForPlacements(
    ctx,
    { id: envelope.id, title: envelope.title },
    documents.map((document) => ({ id: document.id, fileName: document.fileName })),
    signers.map((signer) => ({ id: signer.id, name: signer.name, role: signer.role })),
  );
  if (!asked.ok) return fallback(asked.reason);

  const saved = await saveSignaturePlacements(ctx, envelope.id, asked.answer);
  if (saved.count === 0) return fallback("UNUSABLE");
  return answer({ kind: "AI", count: saved.count, stillMissing: saved.stillMissing, unreadable: asked.unreadable }, saved.count);
}
