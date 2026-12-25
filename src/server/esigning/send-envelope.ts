import { writeAudit } from "@/lib/audit/write-audit";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import type { ScopedTx } from "@/lib/db/scoped-types";
import { ConflictError, ValidationError } from "@/lib/errors";
import { requirePermission } from "@/lib/permissions/require-permission";
import { parseOrThrow } from "@/lib/validation/parse-or-throw";
import { activateRecipient } from "./activate-recipient";
import { buildSigningLink } from "./build-signing-link";
import { signingBaseUrl } from "./signing-base-url";
import { expiresAtFromDays } from "./expires-at-from-days";
import { findSendProblems } from "./find-send-problems";
import { firstActiveSignerIds } from "./first-active-signers";
import { checkGeneratedSources } from "./check-generated-sources";
import { assertDocumentsSeen } from "./assert-documents-seen";
import { assertCompanyNotDeleted } from "./assert-company-not-deleted";
import { assertDraftEnvelope } from "./assert-draft-envelope";
import { loadEnvelope } from "./load-envelope";
import { loadSendSnapshot } from "./load-send-snapshot";
import { lockEnvelopeSources } from "./lock-envelope-sources";
import { personUserId } from "./person-user-id";
import { sendEnvelopeSchema } from "./schemas";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { recordMailOutcome } from "./record-mail-outcome";
import { recordMailProblem } from "./record-mail-problem";
import { sendProblemsMessage } from "./send-problems-message";
import { sendSigningEmail } from "./send-signing-email";
import { syncSignerDocuments } from "./sync-signer-documents";
import { writeEnvelopeEvent } from "./write-envelope-event";

interface Activated {
  recipientId: string;
  name: string;
  email: string | null;
  token: string;
}

// Sends a draft, unless its documents are no longer those the page showed (seen): checks it, gives the first group (or everyone, in parallel) a link, and moves it to Sent.
// lastLook: a check of the caller's, made with everything locked; when it throws, nothing is sent.
// Each link is a fresh token, stored as a hash plus an encrypted copy. Email goes out after the commit.
// Returns the links for staff to copy. emailFailed lists signers whose email could not be sent (their link still works); emailMaybeSent those whose email may have gone out (check Sent Items).
// emailOff names the signers whose email only reached the local outbox, because email is not set up here: nothing went to them.
export async function sendEnvelope(
  ctx: Ctx,
  input: unknown,
  options: { lastLook?: (tx: ScopedTx) => Promise<void> } = {},
): Promise<{ links: { recipientId: string; name: string; url: string }[]; emailFailed: string[]; emailMaybeSent: string[]; emailOff?: string[] }> {
  const data = parseOrThrow(sendEnvelopeSchema, input);
  personUserId(ctx, "send envelopes");
  await requirePermission(ctx, "esigning", "update");
  const base = signingBaseUrl();
  const envelope = await loadEnvelope(ctx, data.envelopeId);
  assertDraftEnvelope(envelope);

  const snapshot = await loadSendSnapshot(ctx, envelope);
  const problems = findSendProblems(snapshot);
  if (problems.length > 0) {
    const fieldErrors: Record<string, string[]> = {};
    for (const problem of problems) (fieldErrors[problem.code] ??= []).push(problem.message);
    throw new ValidationError(sendProblemsMessage(problems), fieldErrors);
  }
  const activeIds = new Set(firstActiveSignerIds(envelope.signingOrder, snapshot.recipients));
  const scoped = getScopedDb(ctx);

  const { activated, expiresAt } = await scoped.$transaction(async (tx) => {
    // Documents first, the envelope after: an edit, an unlock or an agreement save holds the same document lock and then looks for a sent
    // envelope, so whichever of the two comes second sees the first.
    await lockEnvelopeSources(tx, ctx, envelope.id);
    const claimed = await tx.esigningEnvelope.updateMany({
      where: { id: envelope.id, status: "DRAFT", deletedAt: null },
      data: { status: "SENT" },
    });
    if (claimed.count !== 1) throw new ConflictError("This envelope was already sent.");
    // The documents are read again now that they are locked: the ones checked above, and each still the PDF that was added.
    const sources = await checkGeneratedSources(ctx, envelope.id, tx);
    const policy = await tx.esigningEnvelope.findFirst({ where: { id: envelope.id }, select: { companyId: true, expiryDays: true, expiresAt: true } });
    if (policy?.companyId) await assertCompanyNotDeleted(tx, ctx.workspaceId, policy.companyId);
    if (data.seen) assertDocumentsSeen(sources, data.seen);
    await options.lastLook?.(tx);
    const listed = (rows: typeof sources) => rows.map((row) => row.id + row.originalHash).sort().join();
    if (listed(sources) !== listed(snapshot.documents)) throw new ConflictError("The documents of this envelope were changed while it was being sent. Check them and send it again.");
    const changed = sources.find((source) => source.problem);
    if (changed?.problem) throw new ConflictError(changed.problem);
    // A number of days counts from this moment; a fixed date from an older draft is kept, and refused once it has passed.
    const now = new Date();
    const cutoff = policy?.expiryDays ? expiresAtFromDays(policy.expiryDays, now) : (policy?.expiresAt ?? null);
    if (cutoff && cutoff.getTime() <= now.getTime()) throw new ValidationError("The expiry date of this draft has passed. Choose a new expiry in the wizard before sending.");
    if (policy?.expiryDays) await tx.esigningEnvelope.update({ where: { id: envelope.id }, data: { expiresAt: cutoff } });
    // An older draft may list signers on documents where they have no field; from here on they are listed only where they do.
    await syncSignerDocuments(tx, ctx, envelope.id);
    const out: Activated[] = [];
    for (const recipient of snapshot.recipients) {
      if (!activeIds.has(recipient.id)) continue;
      const token = await activateRecipient(tx, ctx, envelope.id, recipient);
      out.push({ recipientId: recipient.id, name: recipient.name, email: recipient.email, token });
    }
    await writeEnvelopeEvent(tx, ctx, { envelopeId: envelope.id, action: "SENT", metadata: { activated: out.length, ...(envelope.deliveryMethod === "SHARE_LINK" ? { shared: true } : {}) } });
    await writeAudit(tx, ctx, {
      action: "ESIGNING_ENVELOPE_SENT",
      resource: "esigning",
      resourceId: envelope.id,
      summary: "Sent " + envelope.title + " to " + out.length + " signer(s)",
    });
    return { activated: out, expiresAt: cutoff };
  });

  const emailFailed: string[] = [];
  const emailMaybeSent: string[] = [];
  const emailOff: string[] = [];
  if (envelope.deliveryMethod === "EMAIL") {
    for (const signer of activated) {
      if (!signer.email) continue;
      const link = buildSigningLink(base, signer.token);
      try {
        const mail = await sendSigningEmail(ctx, "invitation", { ...envelope, expiresAt }, { name: signer.name, email: signer.email }, link);
        if (mail.mode === "outbox") {
          emailOff.push(signer.name);
          await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: signer.recipientId, mail: "invite", mailOff: true });
        } else {
          await recordMailOutcome(ctx, { envelopeId: envelope.id, recipientId: signer.recipientId, mail: "invite", result: "sent" });
        }
      } catch (err) {
        // A send that may have gone out is not reported as failed (the page would invite a resend); it is listed apart, and the signer's link works either way.
        if (isMailMaybeSent(err)) {
          emailMaybeSent.push(signer.recipientId);
          await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: signer.recipientId, mail: "invite", maybeSent: true });
          continue;
        }
        emailFailed.push(signer.recipientId);
        await recordMailProblem(ctx, { envelopeId: envelope.id, recipientId: signer.recipientId, mail: "invite" });
      }
    }
  }
  if (emailMaybeSent.length > 0) {
    // The "Sent" audit row was written before any mail; this one records the doubt. Failing to write it must not hide the send.
    await scoped
      .$transaction((tx) =>
        writeAudit(tx, ctx, {
          action: "ESIGNING_ENVELOPE_EMAIL_MAYBE_SENT",
          resource: "esigning",
          resourceId: envelope.id,
          summary: "The signing email for " + envelope.title + " to " + emailMaybeSent.length + " signer(s) may have been sent: check the Sent Items of the shared mailbox",
          after: { recipientIds: emailMaybeSent },
        }),
      )
      .catch((auditErr: unknown) => void logUnexpectedError("Could not record a maybe-sent signing email", auditErr));
  }
  if (emailOff.length > 0) {
    await scoped
      .$transaction((tx) =>
        writeAudit(tx, ctx, {
          action: "ESIGNING_ENVELOPE_EMAIL_SKIPPED",
          resource: "esigning",
          resourceId: envelope.id,
          summary: "For " + envelope.title + " no signing email was sent: email is not set up here. " + emailOff.length + " signer(s) have a link to share",
        }),
      )
      .catch((auditErr: unknown) => void logUnexpectedError("Could not record that no signing email was sent", auditErr));
  }
  return {
    links: activated.map((signer) => ({
      recipientId: signer.recipientId,
      name: signer.name,
      url: buildSigningLink(base, signer.token),
    })),
    emailFailed,
    emailMaybeSent,
    ...(emailOff.length > 0 ? { emailOff } : {}),
  };
}
