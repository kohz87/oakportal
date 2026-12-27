import type { SettledAnswers } from "@/server/generation/setup/settle-answers";
import type { WizardState } from "./wizard-types";
import { withoutKey } from "./without-key";

// The batch with one company's answers as the server settled them: without anybody who is gone, and with answers that were saved by name moved to their people. Only what was chosen is kept: what the server
// filled in itself is held beside the reading (OpenedCompany.defaults), so that it is read again from the records each time and never becomes somebody's choice (docs/INVARIANTS.md).
export function keepSettled(state: WizardState, companyId: string, settled: SettledAnswers): WizardState {
  const put = <T extends object>(all: Record<string, T>, own: T): Record<string, T> => (Object.keys(own).length > 0 ? { ...all, [companyId]: own } : withoutKey(all, companyId));
  const known = <T,>(all: Readonly<Record<string, T>>, ...stood: (object | undefined)[]) => Object.fromEntries(Object.entries(all).filter(([key]) => stood.some((one) => one !== undefined && Object.hasOwn(one, key))));
  const [answers, people, about, own] = [state.companyAnswers[companyId], state.people[companyId], state.personAnswers[companyId], state.own[companyId]];
  return {
    ...state,
    companyAnswers: put(state.companyAnswers, known(settled.companyAnswers, answers)),
    // Answers saved by name say who they are about only together with their list.
    people: put(state.people, known(settled.people, people, about)),
    personAnswers: put(state.personAnswers, known(settled.personAnswers, about)),
    // The only agreement a company has is no choice either.
    own: put(
      state.own,
      Object.fromEntries(
        Object.entries(settled.own).flatMap(([templateId, { agreementId, ...one }]) => {
          const mine = { ...one, ...(agreementId !== undefined && own?.[templateId]?.agreementId !== undefined ? { agreementId } : {}) };
          return Object.keys(mine).length > 0 || (own && Object.hasOwn(own, templateId)) ? [[templateId, mine]] : [];
        }),
      ),
    ),
  };
}
