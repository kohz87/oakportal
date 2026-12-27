import { endSentence } from "@/lib/labels/end-sentence";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import type { EsignMail, LinkMailInput } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";
import { senderLabel } from "./sender-label";

// The invitation to sign, sent to each signer when an envelope goes out by email. Staff's own subject and message are kept.
export function buildInvitationMail(input: LinkMailInput & { subject: string | null; message: string | null }): EsignMail {
  const who = senderLabel(input.sender);
  const message = input.message?.trim() ?? "";
  const frame = renderEsignMail({
    heading: "You have a document to sign",
    greetingName: input.recipientName,
    document: input.title,
    intro: endSentence("Hello " + input.recipientName + ", " + (who ? who + " asks you to sign " : "you are asked to sign ") + input.title),
    paragraphs: [],
    message,
    button: { label: "Review and sign", url: input.link },
    deadline: input.expiresAt ? "Sign by " + formatDateTimeSgt(input.expiresAt) + ". The link stops working then." : null,
    personalLink: true,
    sender: input.sender,
  });
  return { subject: input.subject?.trim() || "Please sign: " + input.title, text: frame.text, html: frame.html };
}
