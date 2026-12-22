import { toggleId } from "./toggle-id";
import type { WizardState } from "./wizard-types";

// Ticks or unticks a company. An unticked company takes its own people and fees with it, so nothing picked for it can come back or reach
// another company.
export function toggleCompany(state: Pick<WizardState, "companyIds" | "companyAnswers">, companyId: string): Pick<WizardState, "companyIds" | "companyAnswers"> {
  const companyIds = toggleId(state.companyIds, companyId);
  return { companyIds, companyAnswers: Object.fromEntries(Object.entries(state.companyAnswers).filter(([id]) => companyIds.includes(id))) };
}
