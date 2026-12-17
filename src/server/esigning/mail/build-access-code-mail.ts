import type { EsignMail } from "./mail-types";
import { renderEsignMail } from "./render-esign-mail";

// The one-time code mail for a signing link: the code and when it stops working, never the link itself.
export function buildAccessCodeMail(input: { code: string; firmName: string | null }): EsignMail {
  const frame = renderEsignMail({
    heading: "Your signing code",
    intro: "Your one-time code is " + input.code + ". It expires in 10 minutes. If you did not ask for it, you can ignore this email.",
    lead: "Use this code to open your signing page. It expires in 10 minutes. If you did not ask for it, you can ignore this email.",
    code: input.code,
    paragraphs: [],
    button: null,
    deadline: null,
    personalLink: false,
    sender: { senderName: null, firmName: input.firmName },
  });
  return { subject: "Your signing code", text: frame.text, html: frame.html };
}
