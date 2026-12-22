import type { AutomationDraft } from "./draft-state";

// A change to the trigger or the form. Conditions name one form's questions, or a new company's facts, so another form or trigger starts with
// none; choosing the saved one again brings its saved conditions back. Only a response trigger has a form. Pure.
export function applyTriggerPatch(draft: AutomationDraft, saved: AutomationDraft, patch: Partial<Pick<AutomationDraft, "trigger" | "formId">>): AutomationDraft {
  const next = { ...draft, ...patch };
  if (next.trigger !== "FORM_SUBMITTED") {
    const kept = next.trigger === draft.trigger ? draft.conditions : next.trigger === saved.trigger ? saved.conditions : {};
    return { ...next, formId: null, conditions: kept };
  }
  const savedForResponses = saved.trigger === "FORM_SUBMITTED";
  if (draft.trigger !== "FORM_SUBMITTED" && patch.formId === undefined) {
    return { ...next, formId: savedForResponses ? saved.formId : null, conditions: savedForResponses ? saved.conditions : {} };
  }
  if (next.formId === draft.formId) return next;
  return { ...next, conditions: savedForResponses && next.formId === saved.formId ? saved.conditions : {} };
}
