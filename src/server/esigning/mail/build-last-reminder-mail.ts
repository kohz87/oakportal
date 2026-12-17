import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, LinkMailInput } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";
import { senderLabel } from "./sender-label";

// The last reminder before a signing link expires (the one automatic reminder of the expiry window).
export function buildLastReminderMail(input: LinkMailInput): EsignMail {
  const who = senderLabel(input.sender);
  const frame = renderEsignMail({
    tag: { text: "Last reminder", tone: "amber" },
    heading: "Your signing link expires soon",
    greetingName: input.recipientName,
    document: input.title,
    intro: "Hello " + input.recipientName + ", your link to sign " + input.title + " expires soon." + (who ? " " + who + " sent it." : ""),
    paragraphs: [],
    button: { label: "Review and sign", url: input.link },
    deadline: input.expiresAt ? "Sign by " + formatDateTimeSgt(input.expiresAt) + ". The link stops working then." : null,
    personalLink: true,
    sender: input.sender,
  });
  return { subject: "Reminder: " + input.title + " expires soon", text: frame.text, html: frame.html };
}
