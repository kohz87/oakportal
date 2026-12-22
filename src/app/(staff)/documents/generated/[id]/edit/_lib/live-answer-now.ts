import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import type { CompanyAnswer, CompanyQuestion, CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { peopleForQuestion } from "@/lib/templates/company-answers/people-for-question";

// The answer a person or fee question shows for the value the document has: the one person of the company with that name, unless it was typed
// or found with Someone else, or the one fee of that amount, unless it was typed; else the words as typed, with the details in the document. Undefined while it is blank.
export function liveAnswerNow(question: CompanyQuestion, state: LiveState, source: CompanySource): CompanyAnswer | undefined {
  const { value, source: from } = state.fields[question.key]!;
  if (value === "") return undefined;
  if (question.type === "fee") {
    const fees = from === "person" ? [] : (source.fees ?? []).filter((fee) => fee.fixed && fee.amount === value);
    return fees.length === 1 ? { fee: fees[0]!.id } : { text: fieldInputValue(value, "fee") };
  }
  const same = from === "person" || from === "contact" ? [] : peopleForQuestion(question, source.people).flatMap((group) => group.people).filter((person) => person.name === value);
  const keys = new Set(same.map((person) => person.key));
  if (keys.size === 1) return { person: same[0]!.key };
  const details = question.details.map(({ key, type }) => [key, fieldInputValue(state.fields[key]!.value, type)] as const);
  return { text: value, ...(details.length > 0 ? { details: Object.fromEntries(details) } : {}) };
}
