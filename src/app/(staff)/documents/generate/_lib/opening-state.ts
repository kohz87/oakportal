import { newSendKey } from "./new-send-key";
import { INITIAL_WIZARD_STATE, type WizardState, type WizardTemplate } from "./wizard-types";

export interface OpenedWith {
  /** A template chosen on another page (?template=). */
  templateId?: string;
  /** A company chosen on another page (?companyId=). */
  companyId?: string;
  /** The company of the top bar: chosen for the whole app, so for this batch it is a start that is still looked at. */
  barCompanyId?: string;
}

// The batch a page starts with, at the first step that needs something: the documents, then the companies. With both named by the page somebody came from, that is filling in.
export function openingState({ templateId, companyId, barCompanyId }: OpenedWith, templates: readonly WizardTemplate[]): WizardState {
  const ready = templates.some((template) => template.id === templateId && !template.wordFileMissing && !template.wordNeeds?.length);
  const company = companyId ?? barCompanyId;
  const step = !ready ? 1 : companyId === undefined ? 2 : 3;
  return { ...INITIAL_WIZARD_STATE, step, templateIds: ready ? [templateId!] : [], companyIds: company ? [company] : [], ...(step === 3 ? { sendKey: newSendKey() } : {}) };
}
