import type { Ctx } from "@/lib/ctx/types";
import { logUnexpectedError } from "@/lib/log/log-unexpected-error";
import { logger } from "@/lib/log/logger";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { mailAttachmentsFit } from "@/lib/mail/mail-attachments-fit";
import { resolveMailTransport } from "@/lib/mail/resolve-mail-transport";
import { sendMail } from "@/lib/mail/send-mail";
import { buildCompletionMail } from "../mail/build-completion-mail";
import { loadEnvelopeSender } from "../mail/load-envelope-sender";
import { senderPersonOf } from "../mail/sender-person-of";
import { isUnnamedCc } from "../unnamed-cc";
import { recordMailOutcome } from "../record-mail-outcome";
import { buildDownloadUrl } from "./build-download-url";
import { completionFiles, type IssuedForMail } from "./completion-files";
import { DOWNLOAD_TTL_MS } from "./download-ttl";
import type { CompletionBundle } from "./load-completion-bundle";
import { planCompletionCopies } from "./plan-completion-copies";

// Mails the completion notice to signers, CC recipients, the extra copy addresses (as the envelope's settings say) and
// always the sender. Each mail has the signed documents that person may have (documents set to signers only go to the signers
// of that document and the sender) with the certificate, attached. Files too large for the way mail leaves are all linked
// instead (time-limited downloads); without a public base URL there are no links and the mail is told so.
// Each mail's outcome is one event on the envelope trail, which also says when it had no download links.
export async function notifyCompletion(
  ctx: Ctx,
  bundle: CompletionBundle,
  issued: IssuedForMail,
  base: string | null,
  now: Date,
): Promise<void> {
  const env = bundle.envelope;
  // One lookup for the wording and the sender's own copy. It never holds the other mails back.
  let found: Awaited<ReturnType<typeof loadEnvelopeSender>> | null = null;
  try {
    found = await loadEnvelopeSender(ctx, env);
  } catch (err) {
    logUnexpectedError("esigning mail sender", err);
  }
  const member = found?.member ?? null;
  const sender = { senderName: member?.name.trim() || null, firmName: found?.firmName ?? null };
  const senderPerson = senderPersonOf(member);
  const plan = planCompletionCopies({
    notifySignersOnCompletion: env.notifySignersOnCompletion,
    copyCcOnCompletion: env.copyCcOnCompletion,
    completionCopyEmails: env.completionCopyEmails,
    recipients: bundle.recipients,
    documents: bundle.documents,
    assignments: bundle.recipientDocuments,
    sender: senderPerson,
  });
  // If the way out cannot be read, the send fails and is recorded anyway; the smtp limit words the mail meanwhile.
  const transport = (await resolveMailTransport(ctx).catch(() => null))?.kind ?? "smtp";
  for (const copy of plan) {
    const { files, certificateInside } = completionFiles(copy.documentIds, issued);
    const wording = {
      title: env.title,
      certificateId: env.certificateId,
      recipientName: bundle.recipients.some((r) => r.id === copy.recipientId && isUnnamedCc(r)) ? null : copy.name,
      documentCount: copy.documentIds.length > 0 ? copy.documentIds.length : bundle.documents.length,
      certificateInside,
      sender,
      checkUrl: base ? base.replace(/\/+$/, "") + "/verify/" + env.certificateId : null,
    };
    let message = {
      to: [copy.email],
      ...buildCompletionMail({ ...wording, attached: files.map((file) => file.name), links: [], linksExpireAt: null }),
      attachments: files.map(({ name, storedFileId }) => ({ name, storedFileId })),
    };
    const tooLarge = !mailAttachmentsFit(transport, message, files.map((file) => file.size));
    if (tooLarge) {
      const links = base ? files.map((file) => ({ label: file.name, url: buildDownloadUrl(base, env.certificateId, file.artifactId, now.getTime()) })) : [];
      const linked = buildCompletionMail({
        ...wording,
        attached: [],
        links,
        tooLarge,
        linksUnavailable: base === null,
        isSender: copy.isSender,
        linksExpireAt: links.length > 0 ? new Date(now.getTime() + DOWNLOAD_TTL_MS) : null,
      });
      message = { to: [copy.email], ...linked, attachments: [] };
    }
    const outcome = {
      envelopeId: env.id,
      recipientId: copy.recipientId,
      mail: "completion" as const,
      ...(copy.recipientId ? {} : { to: copy.email }),
      // Only a mail that needed links and had none: attached files need nothing more from staff.
      noLinks: tooLarge && base === null,
    };
    try {
      const { mode } = await sendMail(ctx, message);
      const mailOff = mode === "outbox";
      await recordMailOutcome(ctx, { ...outcome, result: mailOff ? "failed" : "sent", mailOff });
    } catch (err) {
      logger.error("completion mail failed", { certificateId: env.certificateId, error: err instanceof Error ? err.message : "unknown" });
      await recordMailOutcome(ctx, { ...outcome, result: isMailMaybeSent(err) ? "maybe" : "failed" });
    }
  }
  if (!senderPerson) {
    const why = found ? { noSender: true } : { senderUnknown: true };
    await recordMailOutcome(ctx, { envelopeId: env.id, recipientId: null, mail: "completion", result: "failed", ...why });
  }
}
