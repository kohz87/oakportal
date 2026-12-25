import type { CompanySeal, DocumentSeal } from "@/lib/seal/document-seal";
import { readSetupSealAction } from "../actions/read-setup-seal-action";
import { documentBlanks } from "./document-blanks";
import type { OpenedCompany } from "./setup-types";

/** By company: the seal of each document, by template, and of who signs them. */
export type PageSeals = Record<string, { documents: CompanySeal["documents"]; signers: DocumentSeal | null }>;

const LOST_CONTACT = "Oakportal could not be reached. Check your connection and try again.";

// The seals of all this page shows, read before the documents are made. A company nobody opened has none: nothing of it was shown. Nor has a document with a blank, which somebody fills
// in later, in its draft; who signs is then not settled either. Gives why it could not be read, in words, instead.
export async function readPageSeals(companyIds: readonly string[], opened: Readonly<Record<string, OpenedCompany>>): Promise<PageSeals | string> {
  const seals: PageSeals = {};
  for (const companyId of companyIds) {
    const all = opened[companyId]?.documents ?? [];
    const whole = all.filter((one) => documentBlanks(one.live) === 0);
    if (whole.length === 0) continue;
    const documents = whole.map((one) => ({ id: one.templateId, title: one.title, version: one.version, shown: one.word ? null : JSON.stringify(one.live), word: one.seal, ids: one.ids }));
    const result = await readSetupSealAction({ companyId, documents }).catch(() => null);
    if (!result?.ok) return result?.error ?? LOST_CONTACT;
    seals[companyId] = { documents: result.seal.documents, signers: whole.length === all.length ? result.seal.signers : null };
  }
  return seals;
}
