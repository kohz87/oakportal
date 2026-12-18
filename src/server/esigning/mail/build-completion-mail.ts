import { countNoun } from "@/lib/labels/count-noun";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, MailSender } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";

// The completion notice. The files are attached and named in the text. When they are too large to attach, the mail carries
// time-limited download links instead, never some of each: one link is a button, several are a list with a link each. The
// public check page is the button when there is nothing to download, and a link otherwise. The text part names the first
// download as the button.
export function buildCompletionMail(input: {
  title: string;
  certificateId: string;
  recipientName: string | null;
  documentCount: number;
  /** The names of the attached files, in order; empty when the mail carries links instead. */
  attached: string[];
  /** Download links, only for files too large to attach. */
  links: { label: string; url: string }[];
  /** Each document file ends with the certificate pages, so there is no separate certificate file. */
  certificateInside: boolean;
  tooLarge?: boolean;
  /** Too large to attach and no link could be made: say where the reader can get a copy. */
  linksUnavailable?: boolean;
  /** This mail is the sender's own copy, so it never tells them to ask the sender. */
  isSender?: boolean;
  checkUrl: string | null;
  linksExpireAt: Date | null;
  /** For a preview, before there is a completion date: how many days the links will work. */
  linksExpireDays?: number;
  sender: MailSender;
}): EsignMail {
  const greeting = input.recipientName ? "Hello " + input.recipientName + ", " : "";
  const signed = input.documentCount > 1 ? "the " + countNoun(input.documentCount, "document") + " are" : "the document is";
  const { sender, certificateInside } = input;
  const idParagraph = "Certificate ID: " + input.certificateId;
  const paragraphs = [idParagraph];
  const links = input.tooLarge && !input.linksUnavailable ? input.links : [];
  if (input.tooLarge) {
    if (input.linksUnavailable) {
      paragraphs.push(
        "The files are too large to attach, and download links could not be made. " +
          (input.isSender
            ? "Download them from the envelope's page in Oakportal."
            : "Ask " + (sender.senderName ?? sender.firmName ?? "the sender") + " for a copy."),
      );
    } else {
      const last = links.length > 1 ? " The certificate of completion is the last pages of each." : " The certificate of completion is its last pages.";
      paragraphs.push("The files are too large to attach. Download them with the links below." + (certificateInside ? last : ""));
    }
  }
  const attachedLead = !certificateInside
    ? "Attached:"
    : input.attached.length > 1
      ? "Attached, with the certificate of completion as the last pages of each:"
      : "Attached, with the certificate of completion as its last pages:";
  const check = input.checkUrl ? [{ label: "Check the certificate", url: input.checkUrl }] : [];
  const [first, ...rest] = links;
  const download = first ? { label: "Download " + first.label, url: first.url } : null;
  const lasts = input.linksExpireAt
    ? "until " + formatDateTimeSgt(input.linksExpireAt)
    : input.linksExpireDays ? "for " + input.linksExpireDays + " days from completion" : null;
  const frame = renderEsignMail({
    tag: { text: "Completed", tone: "oaktree" },
    heading: "All signatures collected",
    greetingName: input.recipientName,
    fileList: input.tooLarge ? null : { lead: attachedLead, names: input.attached },
    intro: greeting + input.title + " is complete: " + signed + " fully signed.",
    paragraphs,
    button: download ?? check[0] ?? null,
    extraLinks: download ? [...rest, ...check] : [],
    deadline: download && lasts ? "The download links work " + lasts + "." : null,
    personalLink: links.length > 0,
    sender,
    completion: { certificateId: input.certificateId, idParagraph, checkUrl: input.checkUrl, downloads: links },
  });
  return { subject: "Completed: " + input.title, text: frame.text, html: frame.html };
}
