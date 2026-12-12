import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError, ConflictError, ValidationError } from "@/lib/errors";
import { envelopeDraftDigest } from "@/server/esigning/envelope-draft-digest";
import { findSendProblems } from "@/server/esigning/find-send-problems";
import { loadEnvelope } from "@/server/esigning/load-envelope";
import { loadSendSnapshot } from "@/server/esigning/load-send-snapshot";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { sendProblemsMessage } from "@/server/esigning/send-problems-message";
import { ENVELOPE_SEND_KEY, ENVELOPE_SENT_ACTION } from "./onboarding-field-keys";
import { assertApproverMay } from "./assert-approver-may";
import type { FieldForApply, ProposalForApply } from "./intake-applier";
import { readAcceptedValue } from "./read-accepted-value";
import { readChangeValue } from "./read-change-value";

// Sends an approved draft as the approving person (needs esigning:update). The send is the service's own, so its guards and its
// email run as usual. A failed signer email does not undo the send: the envelope is already Sent and a person can resend from the
// envelope page, so the count is recorded instead. A repeat apply finds the done-marker and does nothing.
export async function applySendEnvelope(ctx: Ctx, proposal: ProposalForApply, fields: readonly FieldForApply[]): Promise<void> {
  await assertApproverMay(ctx, "esigning", "update", "the e-signing update permission");
  if (readAcceptedValue(fields, ENVELOPE_SEND_KEY) === undefined) {
    throw new ValidationError("Accept the send to send it.");
  }
  const envelopeId = readChangeValue(proposal.changes, "envelopeId");
  const digest = readChangeValue(proposal.changes, "digest");
  if (typeof envelopeId !== "string" || typeof digest !== "string") {
    throw new AppError("This proposal has no envelope to send. Propose sending it again.", "CHANGES_INVALID", 422);
  }
  const scoped = getScopedDb(ctx);
  const done = await scoped.auditLog.findFirst({
    where: { proposalId: proposal.id, action: ENVELOPE_SENT_ACTION },
    select: { id: true },
  });
  if (done) return;

  const envelope = await loadEnvelope(ctx, envelopeId);
  // A re-linked item must not send another company's envelope under the first company's name in the inbox.
  if (readChangeValue(proposal.changes, "op") !== "sendEnvelope" || envelope.companyId !== proposal.companyId) {
    throw new ConflictError("This item is linked to another company. Propose it again.");
  }
  if (envelope.status !== "DRAFT") throw new ConflictError("This envelope is no longer a draft.");
  if ((await envelopeDraftDigest(ctx, envelope.id)) !== digest) {
    throw new ConflictError("This envelope changed since the proposal. Propose sending it again.");
  }
  const problems = findSendProblems(await loadSendSnapshot(ctx, envelope));
  if (problems.length > 0) throw new ValidationError(sendProblemsMessage(problems), { problems: problems.map((p) => p.message) });

  const result = await sendEnvelope(ctx, { envelopeId: envelope.id });
  await scoped.$transaction((tx) =>
    writeAudit(tx, ctx, {
      action: ENVELOPE_SENT_ACTION,
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Sent " + envelope.title + " from an approved proposal" + (result.emailOff ? "; no email was sent (email is not set up here)" : ""),
      proposalId: proposal.id,
      after: { emailFailed: result.emailFailed.length, notEmailed: result.emailOff?.length ?? 0 },
    }),
  );
}
