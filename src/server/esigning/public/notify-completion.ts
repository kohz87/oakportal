import type { Ctx } from "@/lib/ctx/types";
import { logger } from "@/lib/log/logger";
import { isMailMaybeSent } from "@/lib/mail/is-mail-maybe-sent";
import { sendMail } from "@/lib/mail/send-mail";
import { listWorkspaceMembers } from "@/lib/workspace/list-workspace-members";
import { buildCompletionMail } from "./build-completion-mail";
import { buildDownloadUrl, DOWNLOAD_TTL_MS } from "./build-download-url";
import type { CompletionBundle } from "./load-completion-bundle";
import { planCompletionCopies } from "./plan-completion-copies";
import { recordCompletionMail } from "./record-completion-mail";

export interface IssuedForMail {
  documents: { documentId: string; artifactId: string; name: string }[];
  certificate: { artifactId: string; name: string };
}

// Mails the completion notice to signers, CC recipients and the extra copy addresses, as the envelope's settings say.
// Each person gets links to time-limited downloads of the signed PDFs they may have (documents set to signers only go
// to the signers of that document) and, if the envelope says so, of the certificate. No attachments: the mail stays small.
// Without a public base URL there are no links, only the certificate id, and the mail is told so (linksUnavailable).
// Returns how many mails were planned, how many left and how many only may have; the rest did not leave (the local
// outbox sends nothing).
export async function notifyCompletion(
  ctx: Ctx,
  bundle: CompletionBundle,
  issued: IssuedForMail,
  base: string | null,
  now: Date,
): Promise<{ planned: number; sent: number; maybe: number }> {
  const env = bundle.envelope;
  const plan = planCompletionCopies({
    notifySignersOnCompletion: env.notifySignersOnCompletion,
    copyCcOnCompletion: env.copyCcOnCompletion,
    completionCopyEmails: env.completionCopyEmails,
    recipients: bundle.recipients,
    documents: bundle.documents,
    assignments: bundle.recipientDocuments,
  });
  const link = (artifactId: string) => (base ? buildDownloadUrl(base, env.certificateId, artifactId, now.getTime()) : null);
  // The sender's name is extra: a failed lookup never holds the mails back.
  const members = await listWorkspaceMembers(ctx).catch(() => []);
  const senderName = members.find((member) => member.id === env.createdById)?.name ?? null;
  let sent = 0;
  let maybe = 0;
  for (const copy of plan) {
    const links: { label: string; url: string }[] = [];
    for (const doc of issued.documents.filter((d) => copy.documentIds.includes(d.documentId))) {
      const url = link(doc.artifactId);
      if (url) links.push({ label: doc.name, url });
    }
    // The certificate lists every signer's email and IP, so only signers get it; the public check page serves the rest.
    const certUrl = env.attachCertificate && copy.isSigner ? link(issued.certificate.artifactId) : null;
    if (certUrl) links.push({ label: issued.certificate.name, url: certUrl });
    const mail = buildCompletionMail({
      title: env.title,
      certificateId: env.certificateId,
      recipientName: copy.name,
      links,
      checkUrl: base ? base.replace(/\/+$/, "") + "/verify/" + env.certificateId : null,
      linksExpireAt: links.length > 0 ? new Date(now.getTime() + DOWNLOAD_TTL_MS) : null,
      senderName,
      linksUnavailable: base === null,
    });
    const outcome = { envelopeId: env.id, recipientId: copy.recipientId, email: copy.email };
    try {
      const result = await sendMail(ctx, { to: [copy.email], subject: mail.subject, text: mail.text });
      if (result.mode !== "outbox") sent++;
      await recordCompletionMail(ctx, { ...outcome, mode: result.mode });
    } catch (err) {
      if (isMailMaybeSent(err)) maybe++;
      logger.error("completion mail failed", { certificateId: env.certificateId, error: err instanceof Error ? err.message : "unknown" });
      await recordCompletionMail(ctx, { ...outcome, mode: null, maybeSent: isMailMaybeSent(err) });
    }
  }
  return { planned: plan.length, sent, maybe };
}
