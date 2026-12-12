import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { agentActPasses } from "@/lib/permissions/agent-act-passes";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { publicBaseUrl } from "@/server/requests/public-base-url";
import { assertEnvelopeState } from "./assert-envelope-state";
import { assertNotLapsed } from "./assert-not-lapsed";
import { LIVE_STATUSES } from "./live-statuses";
import { loadEnvelope } from "./load-envelope";
import { loadSigningMailKinds } from "./load-signing-mail-kinds";
import { personUserId } from "./person-user-id";
import { reminderEligibility } from "./reminder-eligibility";
import { envelopeOnlySchema } from "./schemas";

export interface RowReminderPlan {
  // invitation: no earlier email is known to have reached this address.
  send: { name: string; email: string; invitation?: true }[];
  /** Waiting signers who get no email. canCopy: they have a signing link staff can copy and send themselves. */
  others: { id: string; name: string; reason: string | null; nextAt: Date | null; canCopy: boolean }[];
  /** Why no email goes out to anyone on this envelope, or null when email works for it. */
  notice: string | null;
}

// What the list's Remind dialog shows. Unlike previewReminders it answers for every open envelope, also one whose links staff
// share or where email is not set up. The same guards; reads only, sends nothing and shows no link.
export async function previewRowReminder(ctx: Ctx, input: unknown): Promise<RowReminderPlan> {
  const { envelopeId } = parseOrThrow(envelopeOnlySchema, input);
  if (!agentActPasses(ctx, "remind_signers")) personUserId(ctx, "send signing reminders");
  await requirePermission(ctx, "esigning", "update");
  const envelope = await loadEnvelope(ctx, envelopeId);
  assertEnvelopeState(envelope, LIVE_STATUSES, "Only a sent or in-progress envelope can send reminders.");
  assertNotLapsed(envelope);
  const scoped = getScopedDb(ctx);
  const signers = await scoped.esigningEnvelopeRecipient.findMany({
    where: { envelopeId: envelope.id, type: "SIGNER", removedAt: null },
    select: { id: true, name: true, email: true, status: true, lastReminderAt: true, signingOrder: true, signingGroup: true, accessTokenEncrypted: true },
    orderBy: [{ signingOrder: "asc" }, { createdAt: "asc" }],
  });
  const hasAddress = publicBaseUrl() !== undefined;
  // No public address comes first: it also explains why there is no link to copy.
  const notice = !hasAddress
    ? "The public address of this site is not set up, so no email goes out and no link can be copied."
    : envelope.deliveryMethod !== "EMAIL"
      ? "You share the links for this envelope, so no email goes out."
      : (await resolveMailTransport(ctx).catch(() => null))?.kind === "outbox"
        ? "Email is not set up here, so no email goes out."
        : null;
  const plan = reminderEligibility(signers, new Date(), envelope.signingOrder);
  const send = notice ? [] : plan.send;
  const kinds = await loadSigningMailKinds(scoped, envelope, send.map((entry) => entry.id));
  const skipped = new Map(plan.skipped.map((entry) => [entry.id, entry]));
  const emailed = new Set(send.map((entry) => entry.id));
  const others = signers
    .filter((signer) => signer.status !== "SIGNED" && signer.status !== "DECLINED" && !emailed.has(signer.id))
    .map((signer) => {
      // With no email at all, being emailed in the last hour is beside the point: only a queued signer or a missing address is said.
      const entry = !notice || signer.status === "QUEUED" || !signer.email ? skipped.get(signer.id) : undefined;
      return {
        id: signer.id,
        name: signer.name,
        reason: entry?.reason ?? null,
        nextAt: entry?.nextAt ?? null,
        canCopy: hasAddress && signer.status !== "QUEUED" && Boolean(signer.accessTokenEncrypted),
      };
    });
  return {
    send: send.map(({ id, name, email }) => (kinds.get(id) === "reminder" ? { name, email } : { name, email, invitation: true as const })),
    others,
    notice,
  };
}
