import type { WizardState } from "./wizard-types";

// What a saved batch draft keeps: the fields the server saves. The search text
// for companies (companyQuery) is not kept, and neither are the lists of people the server filled in (people): a list nobody chose for has whoever the company has when the draft is opened again. One whose answers
// were saved by name is kept, as only it says who they are about.
export function batchDraftPayload(state: WizardState) {
  const { companyQuery: _search, ...kept } = state;
  const people = Object.entries(state.people).flatMap(([companyId, lists]) => {
    const named = Object.entries(lists).filter(([tag]) => Object.hasOwn(state.personAnswers[companyId] ?? {}, tag));
    return named.length > 0 ? [[companyId, Object.fromEntries(named)] as const] : [];
  });
  return { ...kept, people: Object.fromEntries(people), steps: 3 as const };
}
