import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import { isPageOnlyValue } from "@/lib/live-doc/is-page-only-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { CompanyAnswer, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";

// An answer that was picked, with the values it gave the document.
export type PickedAnswer = { key: string; answer: CompanyAnswer; values: Readonly<Record<string, string>> };

// The answer behind the values a document has for a person or a fee: the last pick that gave exactly these, so that Undo brings the pick back and not only its
// words; else what was typed, with the person's other details; nothing on purpose when it is blank. A detail typed on this page alone does not count.
export function answerFromValues(question: CompanyQuestion, state: LiveState, picks: readonly PickedAnswer[]): CompanyAnswer {
  const field = state.fields[question.key]!;
  const details = question.type === "person" ? question.details.filter(({ key }) => Object.hasOwn(state.fields, key) && !isPageOnlyValue(key, state.fields[key]!)) : [];
  const typed = [question.key, ...details.map(({ key }) => key)].some((key) => state.fields[key]!.source === "person");
  const picked = typed ? undefined : picks.findLast((one) => one.key === question.key && [question.key, ...details.map(({ key }) => key)].every((key) => (one.values[key] ?? "") === state.fields[key]!.value));
  if (picked) return picked.answer;
  if (field.value === "") return { none: true };
  const own = Object.fromEntries(details.map(({ key, type }) => [key, fieldInputValue(state.fields[key]!.value, type)]));
  return { text: fieldInputValue(field.value, question.type === "fee" ? "fee" : "text"), ...(details.length > 0 ? { details: own } : {}) };
}
