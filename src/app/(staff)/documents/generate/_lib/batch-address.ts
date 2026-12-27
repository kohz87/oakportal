import type { DocumentAt } from "./document-at";

// The address of a draft of Generate documents. at: the document on its screen, which it opens at again (?at=, read by atFromAddress).
export function batchAddress(draftId: string, at: DocumentAt | null): string {
  return "/documents/generate?draft=" + encodeURIComponent(draftId) + (at ? "&at=" + encodeURIComponent(at.companyId + "." + at.templateId) : "");
}
