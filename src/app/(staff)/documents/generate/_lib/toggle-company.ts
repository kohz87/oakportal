import { toggleId } from "./toggle-id";
import type { WizardState } from "./wizard-types";

// Ticks or unticks a company. An unticked company takes its own answers, people, ticks and documents with it, so nothing kept for it can come back or reach
// another company.
export function toggleCompany(state: WizardState, companyId: string): WizardState {
  const companyIds = toggleId(state.companyIds, companyId);
  const chosen = <T,>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([id]) => companyIds.includes(id)));
  return {
    ...state,
    companyIds,
    companyAnswers: chosen(state.companyAnswers),
    people: chosen(state.people),
    personAnswers: chosen(state.personAnswers),
    own: chosen(state.own),
    wording: chosen(state.wording),
    sectionTicks: { batch: state.sectionTicks.batch, companies: chosen(state.sectionTicks.companies) },
  };
}
