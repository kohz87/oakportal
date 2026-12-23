import type { DocumentAt } from "./document-at";

// The name one document of a batch has in a list of them.
export function documentAtKey({ companyId, templateId }: DocumentAt): string {
  return companyId + "|" + templateId;
}
