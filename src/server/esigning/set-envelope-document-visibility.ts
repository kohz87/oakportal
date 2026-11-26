import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { setEnvelopeDocumentVisibilitySchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Says who gets the signed copy of one document: everyone on the envelope, or only the signers of that document.
// Draft only.
export async function setEnvelopeDocumentVisibility(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(setEnvelopeDocumentVisibilitySchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const document = await scoped.esigningEnvelopeDocument.findFirst({
    where: { id: data.envelopeDocumentId, envelopeId: envelope.id },
    select: { id: true, fileName: true, visibility: true },
  });
  if (!document) throw new NotFoundError("Document not found in this envelope.");
  if (document.visibility === data.visibility) return { ok: true };
  await scoped.$transaction(async (tx) => {
    await tx.esigningEnvelopeDocument.update({ where: { id: document.id }, data: { visibility: data.visibility } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DOCUMENT_VISIBILITY_SET",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Set " + document.fileName + " to " + (data.visibility === "EVERYONE" ? "everyone" : "signers only"),
      before: { visibility: document.visibility },
      after: { visibility: data.visibility },
    });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId: envelope.id,
      action: "CORRECTED",
      metadata: { change: "visibility", envelopeDocumentId: document.id, visibility: data.visibility },
    });
  });
  return { ok: true };
}
