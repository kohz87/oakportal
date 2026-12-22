import { whatThisWillDo } from "@/server/automations/what-this-will-do";
import type { StepNames } from "@/server/automations/step-names";
import type { AutomationDraft } from "./draft-state";

// The "What this will do" sentences for a draft, built from what is on screen (not what was saved).
export function draftSentences(draft: AutomationDraft, formTitle: string | null, questionLabels: Record<string, string>, names?: StepNames): string[] {
  return whatThisWillDo({
    trigger: draft.trigger,
    formTitle,
    conditions: draft.conditions,
    questionLabels,
    steps: draft.steps,
    names,
  });
}
