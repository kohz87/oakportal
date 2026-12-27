import { mailAttachmentsFit } from "@/lib/mail/mail-attachments-fit";
import type { MailTransportName } from "@/lib/mail/transport-types";
import { certificateFileName } from "./certificate-file-name";
import { firstActiveSignerIds } from "./first-active-signers";
import { buildCompletionMail } from "./mail/build-completion-mail";
import type { MailSender } from "./mail/mail-types";
import { completionFiles, type IssuedForMail } from "./public/completion-files";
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
}

export interface OutboundPlanInput {
  envelope: {
    title: string;
    deliveryMethod: string;
    signingOrder: string;
    certificateId: string;
    notifySignersOnCompletion: boolean;
    copyCcOnCompletion: boolean;
    completionCopyEmails: string[];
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
  /** Email is not set up here: signers are given links by hand, and nobody is mailed a copy. */
  mailOff?: boolean;
  /** The way mail leaves, which sets how much can be attached. */
  transport: MailTransportName;
}

// Stands for the certificate check page, so the completion mail is sized as long as the real one.
const PLACEHOLDER_CHECK = "[certificate check page]";

// Who gets what, and when, for the review step. It asks the same rules the sending code uses (the first signers, the completion
// copy plan and the mail builders), so the list cannot drift from what is sent. Writes nothing.
export function buildOutboundPlan(input: OutboundPlanInput): OutboundPerson[] {
  const { envelope, sender, linksUnavailable, mailOff = false } = input;
  const active = input.recipients.filter((recipient) => !recipient.removedAt);
  const emailed = envelope.deliveryMethod === "EMAIL" && !mailOff;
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
  // Whether the completion mail cannot carry its files, asked of the mail builder and the size rule the sending code uses.
  const tooLargeFor = (copy: CompletionCopy): boolean => {
    const { files, certificateInside } = completionFiles(copy.documentIds, issued);
    const mail = buildCompletionMail({
      title: envelope.title,
      certificateId: envelope.certificateId,
      // As the sending code does: a CC person with no name is not greeted by part of their address.
      recipientName: active.some((r) => r.id === copy.recipientId && isUnnamedCc(r)) ? null : copy.name,
      documentCount: copy.documentIds.length > 0 ? copy.documentIds.length : input.documents.length,
      certificateInside,
      checkUrl: linksUnavailable ? null : PLACEHOLDER_CHECK,
      linksExpireAt: null,
      sender,
      attached: files.map((file) => file.name),
      links: [],
    });
    const message = { to: [copy.email], ...mail, attachments: files.map(({ name, storedFileId }) => ({ name, storedFileId })) };
    return !mailAttachmentsFit(input.transport, message, files.map((file) => file.size));
  };
  const completionLines = (copy: CompletionCopy | undefined): OutboundLine[] => {
    if (mailOff) return [{ text: copy?.isSender ? "Every signed document, on the page of this envelope" : "No copy by email when everyone has signed" }];
    if (!copy) return [{ text: "Nothing on completion" }];
    const lines: OutboundLine[] = [];
    const names = namesOf(copy.documentIds);
    if (names.length > 0) lines.push({ text: "On completion", documents: names });
    const tooLarge = tooLargeFor(copy);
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

  // What a signer gets before completion.
  const signerLines = (recipient: (typeof active)[number]): OutboundLine[] => {
    const email = recipient.email?.trim() ?? "";
    const hasEmail = email !== "";
    const now = firstIds.has(recipient.id);
    const receives: OutboundLine[] = [];
    if (emailed && hasEmail) receives.push({ text: now ? "Invitation email now" : "Invitation email when it is their turn" });
    else if (!emailed) receives.push({ text: now ? "Manual link, now" : "Manual link, when it is their turn" });
    if (recipient.requiresAccessCode && hasEmail && !mailOff) receives.push({ text: "One-time code by email when they open the link" });
    const signs = namesOf(input.assignments.filter((row) => row.recipientId === recipient.id).map((row) => row.documentId));
    if (signs.length > 0) receives.push({ text: "Signs", documents: signs });
    return receives;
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
    const signing = ordered.filter((recipient) => recipient.type === "SIGNER").flatMap(signerLines);
    const copy = copyFor(main.email);
    const lines = [...signing, ...completionLines(copy)];
    const names = copy?.names ?? [];
    if (names.length > 1 && !mailOff) {
      const joined = names.length === 2 ? names.join(" and ") : names.slice(0, -1).join(", ") + " and " + names[names.length - 1];
      lines.push({ text: "One email for " + joined + (names.length === 2 ? ", with both sets of documents" : ", with all of their documents") });
    }
    const receives = [...new Map(lines.map((line) => [JSON.stringify(line), line])).values()];
    return { key: main.id, name: [...new Set(ordered.map((recipient) => recipient.name))].join(" and "), address, receives };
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
    });
  }
  // The sender is always listed, also when there is no address to send their copy to.
  if (!input.senderPerson) {
    people.push({ key: "sender", name: "You, the sender", address: "No usable email address", receives: [{ text: "No copy by email" }] });
  }
  return people;
}
