import { taskStepNumberOfWhat } from "@/server/automations/actions/score/task-step-number-of-what";
import type { AutomationActionName } from "@/server/automations/automation-kinds";
import type { DraftStep } from "./draft-state";

// One edit to the steps. Positions are not stored by the screen: the save numbers the steps in the order they are listed.
export type StepEdit = { kind: "add"; actionType: AutomationActionName } | { kind: "remove"; index: number } | { kind: "move"; index: number; by: -1 | 1 } | { kind: "setConfig"; index: number; config: Record<string, unknown> };

// The settings a new step starts with. The company step needs one row to be saved; turning on asks for its value.
const STARTING_CONFIG: Partial<Record<AutomationActionName, Record<string, unknown>>> = {
  AI_REVIEW: { customContext: "", includeAttachmentNames: true },
  UPDATE_RECORDS_FROM_RESPONSE: { contactMatch: "email", proposeNewContact: false, companyFrom: "draft", autoApply: "off" },
  PROPOSE_COMPANY_UPDATE: { fields: [{ companyField: "company.name", source: "const:" }], autoApply: "off" },
  PREPARE_DOCUMENT: { templateIds: [], values: {} },
  START_TASK: { pipelineId: "", titleTemplate: "", dueInDays: null, priority: "MEDIUM" },
  HAND_TO_SCORE: { what: "", instruction: "" },
};

// Applies one edit to the steps and returns the new list. Pure.
export function editSteps(steps: DraftStep[], edit: StepEdit): DraftStep[] {
  const next = steps.map((step) => ({ actionType: step.actionType, config: { ...step.config } }));
  if (edit.kind === "add") {
    next.push({ actionType: edit.actionType, config: structuredClone(STARTING_CONFIG[edit.actionType] ?? {}) });
  } else if (edit.kind === "remove") {
    next.splice(edit.index, 1);
  } else if (edit.kind === "move") {
    const target = edit.index + edit.by;
    if (target < 0 || target >= next.length) return steps;
    const [moved] = next.splice(edit.index, 1);
    next.splice(target, 0, moved!);
  } else {
    const step = next[edit.index];
    if (step) step.config = edit.config;
  }
  // "The task from step N" names a step, not a place: it follows that step, and is cleared when the step is removed.
  if (edit.kind === "remove" || edit.kind === "move") {
    const order = steps.map((_, index) => index);
    const [taken] = order.splice(edit.index, 1);
    if (edit.kind === "move") order.splice(edit.index + edit.by, 0, taken!);
    for (const step of next) {
      const number = step.actionType === "HAND_TO_SCORE" ? taskStepNumberOfWhat(String(step.config.what ?? "")) : null;
      if (number === null || number > steps.length) continue;
      const now = order.indexOf(number - 1);
      step.config.what = now < 0 ? "" : "task_from_step:" + String(now + 1);
    }
  }
  return next;
}
