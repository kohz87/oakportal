import { endSentence } from "@/lib/labels/end-sentence";
import { escapeHtml } from "@/lib/templates/escape-html";

// The email a respondent gets when they ask for a copy of their answers: a short line, the reference, and a link that works for 7 days. No
// answers are in the body. Every value is escaped.
export function buildCopyMail(input: { formTitle: string; reference: string; link: string }): { subject: string; text: string; html: string } {
  const title = input.formTitle.slice(0, 150);
  const sentence = endSentence("Here is a link to your answers to " + title);
  const text = [sentence, "", "Reference: " + input.reference, input.link, "", "This link works for 7 days."].join("\n");
  const html = [
    "<p>" + escapeHtml(sentence) + "</p>",
    "<p>Reference: " + escapeHtml(input.reference) + "</p>",
    '<p><a href="' + escapeHtml(input.link) + '">Open your answers</a></p>',
    "<p>This link works for 7 days.</p>",
  ].join("");
  return { subject: "Your answers to " + title, text, html };
}
