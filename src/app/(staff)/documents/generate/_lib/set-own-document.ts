import type { OwnAnswers, OwnDocumentAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";
import { withoutKey } from "./without-key";

// The answers of the batch with all of one document's own answers changed at once. No empty lists are left behind.
export function setOwnDocument(own: OwnAnswers, at: DocumentAt, answers: OwnDocumentAnswers): OwnAnswers {
  const documents = withoutKey(own[at.companyId] ?? {}, at.templateId);
  const company = Object.keys(answers).length > 0 ? { ...documents, [at.templateId]: answers } : documents;
  const companies = withoutKey(own, at.companyId);
  return Object.keys(company).length > 0 ? { ...companies, [at.companyId]: company } : companies;
}
