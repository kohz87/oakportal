import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError } from "@/lib/errors";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { loadSigningMailKinds } from "./load-signing-mail-kinds";
import { personUserId } from "./person-user-id";
import { type ReminderPlan, reminderEligibility } from "./reminder-eligibility";
import { envelopeOnlySchema } from "./schemas";

// Who a reminder would email now, and who it would skip and why. The same guards as remindSigners; reads only, sends nothing.
export async function previewReminders(ctx: Ctx, input: unknown): Promise<ReminderPlan> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  if (!agentActPasses(ctx, "remind_signers")) personUserId(ctx, "send signing reminders");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can send reminders.");
  assertNotLapsed(envelope);
  if (envelope.deliveryMethod !== "EMAIL") throw new ConflictError("This envelope is not sent by email. Copy a signer's link and send it yourself.");
  const scoped = getScopedDb(ctx);
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true, name: true, email: true, status: true, lastReminderAt: true, signingOrder: true, signingGroup: true },
    orderBy: { createdAt: "asc" },
  });
  const plan = reminderEligibility(signers, new Date(), envelope.signingOrder);
  const kinds = await loadSigningMailKinds(scoped, envelope, plan.send.map((entry) => entry.id));
  return { ...plan, send: plan.send.map((entry) => (kinds.get(entry.id) === "reminder" ? entry : { ...entry, invitation: true as const })) };
}
