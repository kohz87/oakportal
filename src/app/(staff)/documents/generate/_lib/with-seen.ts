import { ownValue } from "@/lib/own-value";
import { documentOfKey } from "./document-of-key";
import { documentTrace } from "./document-trace";
import type { DrawnDocuments } from "./use-setup-documents";
import type { WizardState } from "./wizard-types";

// The batch with a trace of each document as it was on the screen last (documentTrace), which its draft remembers. The same batch when nothing is new.
export function withSeen(state: WizardState, drawn: DrawnDocuments): WizardState {
  const added = Object.entries(drawn).flatMap(([name, { one }]) => {
    const { companyId, templateId } = documentOfKey(name);
    const trace = documentTrace(one);
    return state.companyIds.includes(companyId) && state.templateIds.includes(templateId) && ownValue(ownValue(state.seen, companyId), templateId) !== trace ? [{ companyId, templateId, trace }] : [];
  });
  return added.length === 0 ? state : { ...state, seen: added.reduce((all, { companyId, templateId, trace }) => ({ ...all, [companyId]: { ...ownValue(all, companyId), [templateId]: trace } }), state.seen) };
}
