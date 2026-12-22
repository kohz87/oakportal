import type { AutomationDraft } from "./draft-state";

// The draft as one JSON string for the save action (the server checks it again, field by field).
export function draftPayload(draft: AutomationDraft): string {
  return JSON.stringify({
    name: draft.name,
    description: draft.description.trim() === "" ? null : draft.description,
    trigger: draft.trigger,
    formId: draft.formId,
    conditions: draft.conditions,
    steps: draft.steps,
  });
}
