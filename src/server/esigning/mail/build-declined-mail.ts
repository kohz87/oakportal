import { endSentence } from "@/lib/labels/end-sentence";
import type { EsignMail } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";

// Tells the sender that a signer declined. No button and no link: nobody can sign the envelope any more.
export function buildDeclinedMail(input: { title: string; signerName: string; reason: string; recipientName: string; firmName: string | null }): EsignMail {
  const reason = input.reason.trim();
  const frame = renderEsignMail({
    tag: { text: "Declined", tone: "red" },
    heading: "Signature declined",
    greetingName: input.recipientName,
    document: input.title,
    intro: endSentence("Hello " + input.recipientName + ", " + input.signerName + " declined to sign " + input.title),
    // Only a reason the signer gave is set apart in red.
    paragraphs: ["The envelope has stopped; nobody else can sign it.", ...(reason ? [] : ["No reason was given."])],
    callout: reason ? ["Reason given: " + reason] : [],
    button: null,
    deadline: null,
    personalLink: false,
    sender: { senderName: null, firmName: input.firmName },
  });
  return { subject: "Declined: " + input.title, text: frame.text, html: frame.html };
}
