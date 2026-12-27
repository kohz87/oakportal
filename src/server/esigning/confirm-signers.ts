import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { envelopeOnlySchema } from "./schemas";

export const SIGNERS_CONFIRMED = "ESIGNING_SIGNERS_CONFIRMED";

// "The signers are right", after one of them became two people (listPartedSigners): noted in the envelope's history, and nothing else changes.
export async function confirmSigners(ctx: Ctx, input: unknown): Promise<void> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertDraftEnvelope(envelope);
  await getScopedDb(ctx).$transaction((tx) => writeAudit(tx, ctx, { action: SIGNERS_CONFIRMED, resource: "esigning", resourceId: envelopeId, summary: "Confirmed the signers of " + envelope.title }));
}
