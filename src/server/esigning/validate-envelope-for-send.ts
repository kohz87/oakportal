import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findSendProblems, type SendProblem } from "./find-send-problems";
import { loadEnvelope } from "./load-envelope";
import { loadSendSnapshot } from "./load-send-snapshot";
import { envelopeOnlySchema } from "./schemas";

// Checks a draft against the send rules without changing it.
export async function validateEnvelopeForSend(
  ctx: Ctx,
  input: unknown,
): Promise<{ ok: boolean; problems: SendProblem[] }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  const problems = findSendProblems(await loadSendSnapshot(ctx, envelope));
  return { ok: problems.length === 0, problems };
}
