import { recordFieldType } from "@/lib/templates/record-fields/record-field-type";
import type { WizardState } from "./wizard-types";
import type { DocumentAt } from "./document-at";
import { ownAnswers } from "./own-answers";

// Where the answer of a question of one document is kept. own: for this document only. company: a person, a fee or a changed record value, which each company
// answers for itself; else the question is asked once for the batch.
export function answerHome(state: Pick<WizardState, "own">, at: DocumentAt, key: string, companyKeys: ReadonlySet<string>): { own: boolean; company: boolean } {
  const company = companyKeys.has(key) || recordFieldType(key) !== null;
  return { own: Object.hasOwn(ownAnswers(state.own, at)[company ? "companyAnswers" : "masterValues"] ?? {}, key), company };
}
