import type { AutomationActionName } from "./automation-kinds";
import { recordStepSentence } from "./records-step-sentence";
import { prepareDocumentSentence } from "./actions/documents/prepare-document-sentence";
import { startTaskSentence } from "./actions/tasks/start-task-sentence";
import { handToScoreSentence } from "./actions/score/hand-to-score-sentence";
import type { StepNames } from "./step-names";

// One sentence per step, in its own words. AI review says what it reads and where its review goes.
export function stepSentence(step: { actionType: AutomationActionName; config: Record<string, unknown> }, names: StepNames = {}): string {
  if (step.actionType === "PREPARE_DOCUMENT") {
    const ids = Array.isArray(step.config.templateIds) ? step.config.templateIds : [];
    return prepareDocumentSentence((names.templates ?? []).filter((template) => ids.includes(template.id)).map((template) => template.name));
  }
  if (step.actionType === "START_TASK") {
    return startTaskSentence({
      pipelineName: names.pipelines?.find((pipeline) => pipeline.id === step.config.pipelineId)?.name ?? null,
      titleTemplate: typeof step.config.titleTemplate === "string" ? step.config.titleTemplate : "",
      dueInDays: typeof step.config.dueInDays === "number" ? step.config.dueInDays : null,
    });
  }
  if (step.actionType === "HAND_TO_SCORE") return handToScoreSentence(step.config);
  if (step.actionType === "AI_REVIEW") {
    const custom = typeof step.config.customContext === "string" && step.config.customContext.trim() !== "";
    return "Then AI review reads the response" + (custom ? " using your own instructions" : "") + " and writes a review on it for staff to see.";
  }
  return recordStepSentence(step.actionType, step.config);
}
