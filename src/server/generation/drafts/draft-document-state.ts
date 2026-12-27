import { isRecord } from "@/lib/db/is-record";
import { ownValue } from "@/lib/own-value";
import { hasAnswer } from "./has-answer";
import type { WizardDraftState } from "./schemas";

/** How far one document of a saved batch is: somebody wrote in its text, answered something for it, or neither. */
export type DraftDocumentState = "edited" | "answered" | "open";

type Answers = Pick<WizardDraftState, "masterValues" | "companyAnswers" | "personAnswers" | "people" | "own">;

// The state of one document of a saved batch, from what the draft keeps; never what was typed. wording is the draft's own, unread: only whether there is one counts. The agreement
// chosen for a document is no answer, because the page chooses it itself when there is one. isApart: the draft keeps a person's answers by document (own), so what it has for a whole company beside them is what the
// server filled in from the records; only a draft from before that has a person's answers there.
export function draftDocumentState(state: Answers, wording: unknown, companyId: string, templateId: string, isApart = false): DraftDocumentState {
  const written = isRecord(wording) ? ownValue(wording, companyId) : null;
  if (isRecord(written) && Object.hasOwn(written, templateId)) return "edited";
  const own = { ...ownValue(ownValue(state.own, companyId) ?? {}, templateId), agreementId: undefined };
  return [own, state.masterValues, ...[state.personAnswers, ...(isApart ? [] : [state.companyAnswers, state.people])].map((given) => ownValue<unknown>(given, companyId))].some(hasAnswer) ? "answered" : "open";
}
