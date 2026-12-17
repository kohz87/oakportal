import { mailAttachmentsFit } from "@/lib/mail/mail-attachments-fit";
import type { MailTransportName } from "@/lib/mail/transport-types";
import { DAY_MS } from "@/lib/time/ms-constants";
import { certificateFileName } from "./certificate-file-name";
import { firstActiveSignerIds } from "./first-active-signers";
import { buildCompletionMail } from "./mail/build-completion-mail";
import { buildInvitationMail } from "./mail/build-invitation-mail";
import type { MailSender } from "./mail/mail-types";
import { buildYourTurnMail } from "./mail/build-your-turn-mail";
import { completionFiles, type IssuedForMail } from "./public/completion-files";
import { DOWNLOAD_TTL_MS } from "./public/download-ttl";
import { type CompletionCopy, planCompletionCopies } from "./public/plan-completion-copies";
import { isUnnamedCc } from "./unnamed-cc";
import { signedCopyName } from "./signed-copy-name";

// What the preview adds to each file that will carry the certificate, so it does not say "attached" for files that end up
// just over the limit. Certificate pages measured 10 to 100 KB (30 signers, 400 events); this leaves a wide margin over that. It does not measure
// what signing adds to the document. An estimate: the mail itself is sized from the real files.
export const CERTIFICATE_PAGES_ALLOWANCE_BYTES = 384 * 1024;

/** One thing a person gets; documents are listed one to a line under it. */
export interface OutboundLine {
  text: string;
  documents?: string[];
}

export interface OutboundPerson {
  key: string;
  name: string;
  address: string;
  receives: OutboundLine[];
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
  /** fileSize is the original's: the signed files are not made yet, and are never smaller. */
  documents: { id: string; fileName: string; visibility: string; fileSize: number }[];
  assignments: { recipientId: string; documentId: string }[];
  sender: MailSender;
  /** The person who will send it, who always gets every document; null when they have no usable address. */
  senderPerson: { name: string; email: string } | null;
  /** No public address is set up, so files too large to attach cannot be linked. */
  linksUnavailable: boolean;
  /** The way mail leaves, which sets how much can be attached. */
  transport: MailTransportName;
  now: Date;
}

// Placeholders stand in for the real links in previews: nothing here is a live link.
const PLACEHOLDER_LINK = "[their personal link]";
const PLACEHOLDER_CHECK = "[certificate check page]";
const PLACEHOLDER_DOWNLOAD = "[download link]";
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
    sender: input.senderPerson,
  });
  // In the envelope's document order, so every person's list reads the same way.
  const namesOf = (ids: string[]) => input.documents.filter((doc) => ids.includes(doc.id) && doc.fileName !== "").map((doc) => doc.fileName);
  const keyOf = (email: string) => email.trim().toLowerCase();
  const copyFor = (email: string | null | undefined): CompletionCopy | undefined =>
    email?.trim() ? copies.find((copy) => keyOf(copy.email) === keyOf(email)) : undefined;
  // The files are not made yet, so placeholders stand for them; the names, the numbering, the certificate and the size rule
  // come from what the sending code uses. Each document counts at its original size, plus the allowance where the
  // certificate is added.
  const noFile = { artifactId: "", storedFileId: "-", size: 0 };
  const issued: IssuedForMail = {
    documents: input.documents.map((doc) => {
      const file = { ...noFile, size: doc.fileSize };
      const combined = { ...noFile, size: doc.fileSize + CERTIFICATE_PAGES_ALLOWANCE_BYTES };
      return { documentId: doc.id, name: signedCopyName(doc.fileName), signed: file, combined };
    }),
    certificate: { ...noFile, size: CERTIFICATE_PAGES_ALLOWANCE_BYTES, name: certificateFileName(envelope.certificateId) },
  };
  const completionMail = (copy: CompletionCopy) => {
    const { files, certificateInside } = completionFiles(copy.documentIds, issued);
    const wording = {
      title: envelope.title,
      certificateId: envelope.certificateId,
      // As the sending code does: a CC person with no name is not greeted by part of their address.
      recipientName: active.some((r) => r.id === copy.recipientId && isUnnamedCc(r)) ? null : copy.name,
      documentCount: copy.documentIds.length > 0 ? copy.documentIds.length : input.documents.length,
      certificateInside,
      checkUrl: linksUnavailable ? null : PLACEHOLDER_CHECK,
      linksExpireAt: null,
      sender,
    };
    const attached = buildCompletionMail({ ...wording, attached: files.map((file) => file.name), links: [] });
    const message = { to: [copy.email], ...attached, attachments: files.map(({ name, storedFileId }) => ({ name, storedFileId })) };
    const tooLarge = !mailAttachmentsFit(input.transport, message, files.map((file) => file.size));
    if (!tooLarge) return { mail: attached, tooLarge };
    const links = linksUnavailable ? [] : files.map((file) => ({ label: file.name, url: PLACEHOLDER_DOWNLOAD }));
    const linked = buildCompletionMail({ ...wording, attached: [], links, tooLarge, linksUnavailable, linksExpireDays: DOWNLOAD_DAYS, isSender: copy.isSender });
    return { mail: linked, tooLarge };
  };
  const completionLines = (copy: CompletionCopy | undefined): OutboundLine[] => {
    if (!copy) return [{ text: "Nothing on completion" }];
    const lines: OutboundLine[] = [];
    const names = namesOf(copy.documentIds);
    if (names.length > 0) lines.push({ text: "On completion", documents: names });
    const { tooLarge } = completionMail(copy);
    const certificate =
      names.length === 0 ? "Certificate of completion" : "Certificate of completion as the last pages" + (names.length === 1 ? "" : " of each");
    lines.push({ text: tooLarge ? certificate : certificate + ", attached" });
    if (tooLarge) {
      lines.push({
        text: linksUnavailable
          ? "Too large to attach, and no links can be made: no public address is set up"
          : "Too large to attach: sent as download links",
      });
    }
    if (copy.isSender) lines.push({ text: "As the sender: every document" });
    return lines;
  };

  // One preview per completion mail: the first person who gets it carries it, so a shared address is not shown twice.
  const shownCompletion = new Set<string>();
  const completionPreview = (copy: CompletionCopy): OutboundPerson["previews"] => {
    const key = keyOf(copy.email);
    if (shownCompletion.has(key)) return [];
    shownCompletion.add(key);
    const { mail } = completionMail(copy);
    return [{ label: "Completion", subject: mail.subject, text: mail.text }];
  };

  // What a signer gets before completion, and the invitation that carries it.
  const signerPart = (recipient: (typeof active)[number]): { receives: OutboundLine[]; previews: OutboundPerson["previews"] } => {
    const email = recipient.email?.trim() ?? "";
    const hasEmail = email !== "";
    const now = firstIds.has(recipient.id);
    const receives: OutboundLine[] = [];
    const previews: OutboundPerson["previews"] = [];
    if (emailed && hasEmail) receives.push({ text: now ? "Invitation email now" : "Invitation email when it is their turn" });
    else if (!emailed) receives.push({ text: now ? "Manual link, now" : "Manual link, when it is their turn" });
    if (recipient.requiresAccessCode && hasEmail) receives.push({ text: "One-time code by email when they open the link" });
    const signs = namesOf(input.assignments.filter((row) => row.recipientId === recipient.id).map((row) => row.documentId));
    if (signs.length > 0) receives.push({ text: "Signs", documents: signs });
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
    return { receives, previews };
  };

  // One row for each address: a person who is a signer, in CC and the sender is listed once, as the signer.
  const byAddress = new Map<string, typeof active>();
  for (const recipient of active) {
    const key = recipient.email?.trim() ? keyOf(recipient.email) : "id:" + recipient.id;
    byAddress.set(key, [...(byAddress.get(key) ?? []), recipient]);
  }

  const people: OutboundPerson[] = [...byAddress.values()].map((members) => {
    const ordered = [...members].sort((a, b) => Number(b.type === "SIGNER") - Number(a.type === "SIGNER"));
    const main = ordered[0]!;
    const email = main.email?.trim() ?? "";
    const missing = emailed ? "No email address: add one before sending" : "Manual link";
    const address = email !== "" ? email : main.type === "SIGNER" ? missing : "No email address";
    const parts = ordered.filter((recipient) => recipient.type === "SIGNER").map(signerPart);
    const copy = copyFor(main.email);
    const lines = [...parts.flatMap((part) => part.receives), ...completionLines(copy)];
    const names = copy?.names ?? [];
    if (names.length > 1) {
      const joined = names.length === 2 ? names.join(" and ") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
      lines.push({ text: "One email for " + joined + (names.length === 2 ? ", with both sets of documents" : ", with all of their documents") });
    }
    const receives = [...new Map(lines.map((line) => [JSON.stringify(line), line])).values()];
    const previews = [...parts.flatMap((part) => part.previews), ...(copy ? completionPreview(copy) : [])];
    return { key: main.id, name: [...new Set(ordered.map((recipient) => recipient.name))].join(" and "), address, receives, previews };
  });

  // Extra completion addresses and a sender who belong to nobody on the envelope get a row of their own.
  const onEnvelope = new Set(active.flatMap((recipient) => (recipient.email?.trim() ? [keyOf(recipient.email)] : [])));
  for (const copy of copies) {
    if (onEnvelope.has(keyOf(copy.email))) continue;
    people.push({
      key: copy.isSender ? "sender" : "copy:" + keyOf(copy.email),
      name: copy.isSender ? copy.name ?? "Sender" : "Extra copy address",
      address: copy.email,
      receives: completionLines(copy),
      previews: completionPreview(copy),
    });
  }
  // The sender is always listed, also when there is no address to send their copy to.
  if (!input.senderPerson) {
    people.push({ key: "sender", name: "You, the sender", address: "No usable email address", receives: [{ text: "No copy by email" }], previews: [] });
  }
  return people;
}
