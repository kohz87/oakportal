import type { EsignMail } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";

// Tells the sender that a signer declined. No button and no link: nobody can sign the envelope any more.
export function buildDeclinedMail(input: { title: string; signerName: string; reason: string; recipientName: string; firmName: string | null }): EsignMail {
  const reason = input.reason.trim();
  const frame = renderEsignMail({
    intro: "Hello " + input.recipientName + ", " + input.signerName + " declined to sign " + input.title + ".",
    paragraphs: ["The envelope has stopped; nobody else can sign it.", reason ? "Reason given: " + reason : "No reason was given."],
    button: null,
    deadline: null,
    personalLink: false,
    sender: { senderName: null, firmName: input.firmName },
  });
  return { subject: "Declined: " + input.title, text: frame.text, html: frame.html };
}
