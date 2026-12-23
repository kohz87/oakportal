import { followLetter } from "@/lib/templates/letter/follow-letter";
import { pageFontOf } from "@/lib/templates/page-font-of";
import { documentLetterRule } from "./document-letter-rule";
import { prepareDocumentBody } from "./prepare-document-body";
import { wrapDocumentHtml } from "./wrap-document-html";

// The page of a document whose text was edited, and its cleaned text. Its fonts, its spacing and the rule for its sizes are those of the page it was.
export function editedDocumentHtml(stored: string, html: string): { body: string; content: string } {
  const rule = documentLetterRule(stored);
  const cleaned = prepareDocumentBody(html);
  const body = rule === "now" ? followLetter(cleaned) : cleaned;
  return { body, content: wrapDocumentHtml(body, pageFontOf(stored), rule) };
}
