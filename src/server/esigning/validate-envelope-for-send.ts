import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { findMovedPageWarnings } from "./anchors/find-moved-page-warnings";
import { findScopeLineWarnings } from "./anchors/find-scope-line-warnings";
import { findUnsignedBlockWarnings } from "./anchors/find-unsigned-block-warnings";
import { findSendProblems, type SendProblem } from "./find-send-problems";
import { findSendWarnings } from "./find-send-warnings";
import { loadEnvelope } from "./load-envelope";
import { loadSendSnapshot } from "./load-send-snapshot";
import { envelopeOnlySchema } from "./schemas";

// Checks a draft against the send rules without changing it. Warnings (text that cannot be printed, signature blocks without a box, lines to sign in a scope of work, boxes on a page that changed) never block.
// withoutAddresses leaves email addresses out of the warnings, for callers that must not see them (the agent).
export async function validateEnvelopeForSend(
  ctx: Ctx,
  input: unknown,
  options: { withoutAddresses?: boolean } = {},
): Promise<{ ok: boolean; problems: SendProblem[]; warnings: string[] }> {
  const data = parseOrThrow(envelopeOnlySchema, input);
  await requirePermission(ctx, "esigning", "read");
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  const snapshot = await loadSendSnapshot(ctx, envelope);
  const problems = findSendProblems(snapshot);
  const shown = options.withoutAddresses ? { ...snapshot, recipients: snapshot.recipients.map((r) => ({ ...r, email: null })) } : snapshot;
  return { ok: problems.length === 0, problems, warnings: [...findSendWarnings(shown), ...(await findUnsignedBlockWarnings(ctx, envelope.id)), ...(await findScopeLineWarnings(ctx, envelope.id)), ...(await findMovedPageWarnings(ctx, envelope.id))] };
}
