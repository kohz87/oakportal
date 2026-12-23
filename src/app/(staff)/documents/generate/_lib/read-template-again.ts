import { setSectionTick } from "./set-section-tick";
import type { WizardState } from "./wizard-types";

// The batch with one template at another version. Its ticks were given for sections the new text may not have, so they start again; answers stay.
export function readTemplateAgain(state: WizardState, templateId: string, version: number): WizardState {
  const sectionTicks = [undefined, ...Object.keys(state.sectionTicks.companies)].reduce((ticks, companyId) => {
    const ids = Object.keys((companyId === undefined ? ticks.batch : ticks.companies[companyId])?.[templateId] ?? {});
    return ids.reduce((now, sectionId) => setSectionTick(now, { templateId, sectionId, ...(companyId === undefined ? {} : { companyId }) }, null), ticks);
  }, state.sectionTicks);
  return { ...state, sectionTicks, versions: { ...state.versions, [templateId]: version } };
}
