import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { personUserId } from "./person-user-id";
import { setEnvelopeDocumentOrderSchema } from "./schemas";
import { writeEnvelopeEvent } from "./write-envelope-event";

// Saves the order of the documents of a draft envelope in one transaction. Negative sort orders are used as temporary
// values, so the unique envelope and sort order pair never clashes while rows move.
export async function setEnvelopeDocumentOrder(ctx: Ctx, input: unknown): Promise<{ ok: true }> {
  const data = parseOrThrow(setEnvelopeDocumentOrderSchema, input);
  personUserId(ctx, "change envelopes");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);
  const scoped = getScopedDb(ctx);
  const current = await scoped.esigningEnvelopeDocument.findMany({
    where: { envelopeId: envelope.id },
    select: { id: true, sortOrder: true },
    orderBy: { sortOrder: "asc" },
  });
  const wanted = data.envelopeDocumentIds;
  if (wanted.length !== current.length || new Set(wanted).size !== wanted.length || !current.every((row) => wanted.includes(row.id))) {
    throw new ValidationError("The documents changed. Refresh and try again.");
  }
  if (current.every((row, i) => row.id === wanted[i])) return { ok: true };

  await scoped.$transaction(async (tx) => {
    for (const [i, id] of wanted.entries()) {
      await tx.esigningEnvelopeDocument.update({ where: { id }, data: { sortOrder: -(i + 1) } });
    }
    for (const [i, id] of wanted.entries()) {
      await tx.esigningEnvelopeDocument.update({ where: { id }, data: { sortOrder: i } });
    }
    await writeAudit(tx, ctx, {
      action: "ESIGNING_DOCUMENTS_REORDERED",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Changed the document order of " + envelope.title,
    });
    await writeEnvelopeEvent(tx, ctx, {
      envelopeId: envelope.id,
      action: "CORRECTED",
      metadata: { change: "document_order" },
    });
  });
  return { ok: true };
}
