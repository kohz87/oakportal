import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { ONLY_ON_PAGE_NOTE } from "@/lib/live-doc/only-on-page-note";
import type { CompanyAnswer, CompanyQuestion } from "@/lib/templates/company-answers/company-answer-types";
import type { LiveValues } from "../../_live/_lib/set-live-values";

// Changed values, where a detail typed over that of a picked person is marked as this page's own: the person stays picked, with their ID number, and no
// other document takes the detail over.
export function keepPickedPerson(state: LiveState, values: LiveValues, questions: readonly CompanyQuestion[], answerOf: (key: string) => CompanyAnswer | undefined): LiveValues {
  const picked = questions.flatMap((question) => {
    const answer = question.type === "person" && !Object.hasOwn(values, question.key) ? answerOf(question.key) : undefined;
    return question.type === "person" && answer && "person" in answer ? question.details.map((detail) => detail.key) : [];
  });
  return Object.fromEntries(Object.entries(values).map(([key, value]) => [key, picked.includes(key) && Object.hasOwn(state.fields, key) && value.source === "person" ? { ...value, sourceNote: ONLY_ON_PAGE_NOTE } : value]));
}
