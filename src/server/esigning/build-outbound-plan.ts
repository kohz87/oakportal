import { DAY_MS } from "@/lib/time/ms-constants";
import { certificateFileName } from "./certificate-file-name";
import { firstActiveSignerIds } from "./first-active-signers";
import { buildCompletionMail } from "./mail/build-completion-mail";
import { buildInvitationMail } from "./mail/build-invitation-mail";
import type { MailSender } from "./mail/mail-types";
import { buildYourTurnMail } from "./mail/build-your-turn-mail";
import { DOWNLOAD_TTL_MS } from "./public/download-ttl";
import { type CompletionCopy, planCompletionCopies } from "./public/plan-completion-copies";
import { signedCopyName } from "./signed-copy-name";

export interface OutboundPerson {
  key: string;
  name: string;
  address: string;
  receives: string[];
  previews: { label: string; subject: string; text: string }[];
}

export interface OutboundPlanInput {
  envelope: {
    title: string;
    emailSubject: string | null;
    message: string | null;
    deliveryMethod: string;
    signingOrder: string;
    certificateId: string;
    notifySignersOnCompletion: boolean;
    copyCcOnCompletion: boolean;
    completionCopyEmails: string[];
    attachCertificate: boolean;
    expiresAt: Date | null;
  };
  recipients: {
    id: string;
    name: string;
    email: string | null;
    type: string;
    removedAt: Date | null;
    requiresAccessCode: boolean;
    signingOrder: number | null;
    signingGroup: string | null;
  }[];
  documents: { id: string; fileName: string; visibility: string }[];
  assignments: { recipientId: string; documentId: string }[];
  sender: MailSender;
  /** No public address is set up, so the completion mail cannot carry any link. */
  linksUnavailable: boolean;
  now: Date;
}

// Placeholders stand in for the real links in previews: nothing here is a live link.
const PLACEHOLDER_LINK = "[their personal link]";
const PLACEHOLDER_DOWNLOAD = "[download link]";
const PLACEHOLDER_CHECK = "[certificate check page]";
const DOWNLOAD_DAYS = Math.round(DOWNLOAD_TTL_MS / DAY_MS);

// Who gets what, and when, for the review step. It asks the same rules the sending code uses (the first signers, the completion
// copy plan and the mail builders), so the list cannot drift from what is sent. Writes nothing.
export function buildOutboundPlan(input: OutboundPlanInput): OutboundPerson[] {
  const { envelope, sender, linksUnavailable } = input;
  const active = input.recipients.filter((recipient) => !recipient.removedAt);
  const emailed = envelope.deliveryMethod === "EMAIL";
  const firstIds = new Set(firstActiveSignerIds(envelope.signingOrder, active));
  const copies = planCompletionCopies({
    notifySignersOnCompletion: envelope.notifySignersOnCompletion,
    copyCcOnCompletion: envelope.copyCcOnCompletion,
    completionCopyEmails: envelope.completionCopyEmails,
    recipients: active,
    documents: input.documents,
    assignments: input.assignments,
  });
  const docName = new Map(input.documents.map((doc) => [doc.id, doc.fileName]));
  const namesOf = (ids: string[]) => ids.map((id) => docName.get(id) ?? "").filter((name) => name !== "");
  const keyOf = (email: string) => email.trim().toLowerCase();
  const copyFor = (email: string | null | undefined): CompletionCopy | undefined =>
    email?.trim() ? copies.find((copy) => keyOf(copy.email) === keyOf(email)) : undefined;
  const completionLines = (copy: CompletionCopy | undefined): string[] => {
    if (!copy) return ["Nothing on completion"];
    if (linksUnavailable) return ["On completion: an email without download links, because no public address is set up"];
    const lines: string[] = [];
    const names = namesOf(copy.documentIds);
    if (names.length > 0) lines.push("On completion: " + names.join(", "));
    lines.push(copy.isSigner && envelope.attachCertificate ? "Certificate download link (works " + DOWNLOAD_DAYS + " days)" : "Certificate check page only");
    return lines;
  };

  // One preview per completion mail: the first person who gets it carries it, so a shared address is not shown twice.
  const shownCompletion = new Set<string>();
  const completionPreview = (copy: CompletionCopy): OutboundPerson["previews"] => {
    const key = keyOf(copy.email);
    if (shownCompletion.has(key)) return [];
    shownCompletion.add(key);
    const links = namesOf(copy.documentIds).map((name) => ({ label: signedCopyName(name), url: PLACEHOLDER_DOWNLOAD }));
    if (copy.isSigner && envelope.attachCertificate) links.push({ label: certificateFileName(envelope.certificateId), url: PLACEHOLDER_DOWNLOAD });
    const mail = buildCompletionMail({
      title: envelope.title,
      certificateId: envelope.certificateId,
      recipientName: copy.name,
      documentCount: copy.documentIds.length > 0 ? copy.documentIds.length : input.documents.length,
      links,
      checkUrl: linksUnavailable ? null : PLACEHOLDER_CHECK,
      linksUnavailable,
      linksExpireAt: null,
      linksExpireDays: DOWNLOAD_DAYS,
      sender,
    });
    return [{ label: "Completion", subject: mail.subject, text: mail.text }];
  };

  const people: OutboundPerson[] = active.map((recipient) => {
    const isSigner = recipient.type === "SIGNER";
    const email = recipient.email?.trim() ?? "";
    const hasEmail = email !== "";
    const missing = emailed ? "No email address: add one before sending" : "Link you share";
    const address = hasEmail ? email : isSigner ? missing : "No email address";
    const receives: string[] = [];
    const previews: OutboundPerson["previews"] = [];
    if (isSigner) {
      const now = firstIds.has(recipient.id);
      if (emailed && hasEmail) receives.push(now ? "Invitation email now" : "Invitation email when it is their turn");
      else if (!emailed) receives.push(now ? "Link you share, now" : "Link you share, when it is their turn");
      if (recipient.requiresAccessCode && hasEmail) receives.push("One-time code by email when they open the link");
      const signs = namesOf(input.assignments.filter((row) => row.recipientId === recipient.id).map((row) => row.documentId));
      if (signs.length > 0) receives.push("Signs: " + signs.join(", "));
      if (emailed && hasEmail) {
        const mail = {
          title: envelope.title,
          recipientName: recipient.name,
          link: PLACEHOLDER_LINK,
          expiresAt: envelope.expiresAt,
          sender,
          subject: envelope.emailSubject,
          message: envelope.message,
        };
        const invite = now ? buildInvitationMail(mail) : buildYourTurnMail(mail);
        previews.push({ label: now ? "Invitation" : "Your turn", subject: invite.subject, text: invite.text });
      }
    }
    const copy = copyFor(recipient.email);
    receives.push(...completionLines(copy));
    const names = copy?.names ?? [];
    if (names.length > 1) {
      const joined = names.length === 2 ? names.join(" and ") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
      receives.push("One email for " + joined + (names.length === 2 ? ", with both sets of documents" : ", with all of their documents"));
    }
    if (copy) previews.push(...completionPreview(copy));
    return { key: recipient.id, name: recipient.name, address, receives, previews };
  });

  // Extra completion addresses that belong to nobody on the envelope: a check page and the everyone-documents only.
  const onEnvelope = new Set(active.flatMap((recipient) => (recipient.email?.trim() ? [keyOf(recipient.email)] : [])));
  for (const copy of copies) {
    if (onEnvelope.has(keyOf(copy.email))) continue;
    people.push({
      key: "copy:" + keyOf(copy.email),
      name: "Extra copy address",
      address: copy.email,
      receives: completionLines(copy),
      previews: completionPreview(copy),
    });
  }
  return people;
}
