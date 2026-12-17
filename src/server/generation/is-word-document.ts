// Whether a generated document is a Word document: an Oakcloud template's Word file, or a document imported as one. Its text is edited as
// the Word file, not as HTML.
import { isOakDocTemplate } from "@/lib/templates/is-oak-doc-template";
import { isImportedWordDocument } from "./is-imported-word-document";

export function isWordDocument(doc: { id: string; contentJson: unknown; metadata: unknown }): boolean {
  return isOakDocTemplate(doc.contentJson) || isImportedWordDocument(doc);
}
