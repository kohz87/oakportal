import type { WizardState } from "./wizard-types";

// The batch with these templates. One that is taken out takes with it what was kept for its documents alone: its ticks, its own answers, its wording and its version.
export function chooseTemplates(state: WizardState, templateIds: string[]): WizardState {
  const chosen = <T,>(all: Record<string, T>) => Object.fromEntries(Object.entries(all).filter(([id]) => templateIds.includes(id)));
  const ofCompanies = <T,>(all: Record<string, Record<string, T>>) => Object.fromEntries(Object.entries(all).flatMap(([id, list]) => (Object.keys(chosen(list)).length > 0 ? [[id, chosen(list)]] : [])));
  return {
    ...state,
    templateIds,
    versions: chosen(state.versions),
    own: ofCompanies(state.own),
    wording: ofCompanies(state.wording),
    sectionTicks: { batch: chosen(state.sectionTicks.batch), companies: ofCompanies(state.sectionTicks.companies) },
  };
}
