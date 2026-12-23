import { letterMarkOf } from "@/lib/templates/letter/letter-mark-of";
import { prepareDocumentBody } from "./prepare-document-body";

// The editable body of a stored document: what sits inside <main> of the printable page, cleaned.
export function readEditableHtml(content: string): string {
  const start = content.indexOf("<main>");
  const end = content.lastIndexOf("</main>");
  const body = start >= 0 && end > start ? content.slice(start + "<main>".length, end) : content;
  return prepareDocumentBody(body, letterMarkOf(content) ? "now" : "before");
}
