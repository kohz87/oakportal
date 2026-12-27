import type { DocumentAt } from "./document-at";

// The document an address names (batchAddress), or undefined. One that is not in the batch any more is no harm: the page then opens the first.
export function atFromAddress(at: unknown): DocumentAt | undefined {
  const [, companyId, templateId] = (typeof at === "string" && /^([\w-]{1,64})\.([\w-]{1,64})$/.exec(at)) || [];
  return companyId && templateId ? { companyId, templateId } : undefined;
}
