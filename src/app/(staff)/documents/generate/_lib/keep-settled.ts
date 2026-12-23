import type { SettledAnswers } from "@/server/generation/setup/settle-answers";
import type { WizardState } from "./wizard-types";
import { withoutKey } from "./without-key";

// The batch with one company's answers as the server settled them: a default for what nobody has touched, and nobody who is gone.
export function keepSettled(state: WizardState, companyId: string, settled: SettledAnswers): WizardState {
  const put = <T extends object>(all: Record<string, T>, own: T): Record<string, T> => (Object.keys(own).length > 0 ? { ...all, [companyId]: own } : withoutKey(all, companyId));
  return {
    ...state,
    companyAnswers: put(state.companyAnswers, settled.companyAnswers),
    people: put(state.people, settled.people),
    personAnswers: put(state.personAnswers, settled.personAnswers),
    own: put(state.own, settled.own),
  };
}
