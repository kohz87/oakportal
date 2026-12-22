import { toggleId } from "./toggle-id";
import type { WizardState } from "./wizard-types";

type Kept = Pick<WizardState, "companyIds" | "companyAnswers" | "sectionTicks">;

// Ticks or unticks a company. An unticked company takes its own people, fees and section ticks with it, so nothing picked for it can come back or reach
// another company.
export function toggleCompany(state: Kept, companyId: string): Kept {
  const companyIds = toggleId(state.companyIds, companyId);
  const { batch, companies } = state.sectionTicks;
  return {
    companyIds,
    companyAnswers: Object.fromEntries(Object.entries(state.companyAnswers).filter(([id]) => companyIds.includes(id))),
    sectionTicks: { batch, companies: Object.fromEntries(Object.entries(companies).filter(([id]) => companyIds.includes(id))) },
  };
}
