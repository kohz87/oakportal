import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, MailSender } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";

// The completion notice. Links go to time-limited downloads (the first one is the button); there are no attachments. The public
// check page is the button for someone with nothing to download, and a link otherwise.
export function buildCompletionMail(input: {
  title: string;
  certificateId: string;
  recipientName: string | null;
  documentCount: number;
  links: { label: string; url: string }[];
  checkUrl: string | null;
  linksExpireAt: Date | null;
  /** For a preview, before there is a completion date: how many days the links will work. */
  linksExpireDays?: number;
  sender: MailSender;
  /** The download links could not be made: say so, and whom to ask for a copy. */
  linksUnavailable?: boolean;
  /** Who to ask for a copy, and who the help line names; else the sender's name, if known. */
  senderName?: string | null;
}): EsignMail {
  const greeting = input.recipientName ? "Hello " + input.recipientName + ", " : "";
  const signed = input.documentCount > 1 ? "the " + input.documentCount + " documents are" : "the document is";
  const sender = { ...input.sender, senderName: input.senderName?.trim() || input.sender.senderName };
  const links = input.linksUnavailable ? [] : input.links;
  const paragraphs = ["Certificate ID: " + input.certificateId];
  if (input.linksUnavailable) paragraphs.push("The download links could not be made. Ask " + (sender.senderName ?? "the sender") + " for a copy.");
  const check = input.checkUrl ? [{ label: "Check the certificate", url: input.checkUrl }] : [];
  const [first, ...rest] = links;
  const download = first ? { label: "Download " + first.label, url: first.url } : null;
  const lasts = input.linksExpireAt
    ? "until " + formatDateTimeSgt(input.linksExpireAt)
    : input.linksExpireDays ? "for " + input.linksExpireDays + " days from completion" : null;
  const frame = renderEsignMail({
    intro: greeting + input.title + " is complete: " + signed + " fully signed.",
    paragraphs,
    button: download ?? check[0] ?? null,
    extraLinks: download ? [...rest, ...check] : [],
    deadline: download && lasts ? "The download links work " + lasts + "." : null,
    personalLink: links.length > 0,
    sender,
  });
  return { subject: "Completed: " + input.title, text: frame.text, html: frame.html };
}
