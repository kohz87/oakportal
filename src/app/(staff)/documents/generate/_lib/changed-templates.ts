import type { OpenedCompany } from "./setup-types";
import type { WizardState } from "./wizard-types";

// The templates somebody saved after this batch read them: its documents still have the text it was started with.
export function changedTemplates(state: Pick<WizardState, "templateIds" | "versions">, companies: Readonly<Record<string, Pick<OpenedCompany, "versions">>>): string[] {
  const now = Object.assign({}, ...Object.values(companies).map((company) => company.versions)) as Record<string, number>;
  return state.templateIds.filter((id) => state.versions[id] !== undefined && now[id] !== undefined && state.versions[id] !== now[id]);
}
