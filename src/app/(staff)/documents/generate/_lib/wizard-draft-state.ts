import type { WizardCompany, WizardState, WizardTemplate } from "./wizard-types";
import { INITIAL_WIZARD_STATE } from "./wizard-types";

type SavedState = Pick<WizardState, "step" | "templateIds" | "companyIds" | "category" | "query" | "masterValues"> & Partial<Pick<WizardState, "personAnswers">>;

// The wizard state to start from when a saved draft is resumed. Templates that no longer exist or are Word templates without their Word file, and companies that no longer exist, are dropped,
// and the step falls back so the person never lands on a step they cannot use.
export function wizardStateFromDraft(saved: SavedState, templates: readonly WizardTemplate[], companies: readonly WizardCompany[]): WizardState {
  const templateIds = saved.templateIds.filter((id) => templates.some((template) => template.id === id && !template.wordFileMissing && !template.wordNeeds?.length));
  const companyIds = saved.companyIds.filter((id) => companies.some((company) => company.id === id));
  const maxStep = templateIds.length === 0 ? 1 : companyIds.length === 0 ? 2 : 4;
  return {
    ...INITIAL_WIZARD_STATE,
    step: Math.min(saved.step, maxStep),
    templateIds,
    companyIds,
    category: saved.category,
    query: saved.query,
    masterValues: saved.masterValues,
    personAnswers: Object.fromEntries(Object.entries(saved.personAnswers ?? {}).filter(([companyId]) => companyIds.includes(companyId))),
  };
}
