import type { OwnAnswers, OwnDocumentAnswers } from "@/server/generation/setup/own-answers-schema";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";
import { withoutKey } from "./without-key";

// Gives one document an answer of its own, or with undefined takes it away, so the document follows the others again. No empty lists are left behind.
export function setOwnAnswer<K extends keyof OwnDocumentAnswers>(own: OwnAnswers, at: DocumentAt, kind: K, key: string, answer: NonNullable<OwnDocumentAnswers[K]>[string] | undefined): OwnAnswers {
  const mine = ownAnswers(own, at);
  const rest = withoutKey((mine[kind] ?? {}) as Record<string, unknown>, key);
  const list = answer === undefined ? rest : { ...rest, [key]: answer };
  const others = withoutKey<unknown>(mine, kind);
  const next = (Object.keys(list).length > 0 ? { ...others, [kind]: list } : others) as OwnDocumentAnswers;
  const documents = withoutKey(own[at.companyId] ?? {}, at.templateId);
  const company = Object.keys(next).length > 0 ? { ...documents, [at.templateId]: next } : documents;
  const companies = withoutKey(own, at.companyId);
  return Object.keys(company).length > 0 ? { ...companies, [at.companyId]: company } : companies;
}
