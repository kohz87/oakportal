import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, LinkMailInput } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";
import { senderLabel } from "./sender-label";

// A reminder to sign. Manual and automatic reminders are the same mail; neither takes a custom subject or message.
export function buildReminderMail(input: LinkMailInput): EsignMail {
  const who = senderLabel(input.sender);
  const frame = renderEsignMail({
    tag: { text: "Reminder", tone: "amber" },
    heading: "Still waiting for your signature",
    greetingName: input.recipientName,
    document: input.title,
    intro: "Hello " + input.recipientName + ", this is a reminder to sign " + input.title + (who ? ", sent by " + who : "") + ".",
    paragraphs: [],
    button: { label: "Review and sign", url: input.link },
    deadline: input.expiresAt ? "Sign by " + formatDateTimeSgt(input.expiresAt) + ". The link stops working then." : null,
    personalLink: true,
    sender: input.sender,
  });
  return { subject: "Reminder: please sign " + input.title, text: frame.text, html: frame.html };
}
