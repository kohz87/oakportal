import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, LinkMailInput } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";
import { senderLabel } from "./sender-label";

// Sent to the next signer when their turn comes in a sequential or grouped envelope. Staff's own subject and message are kept.
export function buildYourTurnMail(input: LinkMailInput & { subject: string | null; message: string | null }): EsignMail {
  const who = senderLabel(input.sender);
  const message = input.message?.trim() ?? "";
  const frame = renderEsignMail({
    heading: "It is your turn to sign",
    greetingName: input.recipientName,
    document: input.title,
    intro: "Hello " + input.recipientName + ", it is now your turn to sign " + input.title + (who ? ", sent by " + who : "") + ".",
    paragraphs: [],
    message,
    button: { label: "Review and sign", url: input.link },
    deadline: input.expiresAt ? "Sign by " + formatDateTimeSgt(input.expiresAt) + ". The link stops working then." : null,
    personalLink: true,
    sender: input.sender,
  });
  return { subject: input.subject?.trim() || "Your turn to sign: " + input.title, text: frame.text, html: frame.html };
}
