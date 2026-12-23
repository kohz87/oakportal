import type { OwnAnswers, OwnDocumentAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";

// The answers that hold for this document only, or none.
export function ownAnswers(own: OwnAnswers, { companyId, templateId }: DocumentAt): OwnDocumentAnswers {
  return (Object.hasOwn(own, companyId) && Object.hasOwn(own[companyId]!, templateId) && own[companyId]![templateId]) || {};
}
