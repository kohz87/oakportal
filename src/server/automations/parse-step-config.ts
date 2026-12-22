import { ValidationError } from "@/lib/errors";
import { aiReviewConfigSchema } from "./actions/ai-review/ai-review-config-schema";
import { companyUpdateConfigSchema, updateRecordsConfigSchema } from "./actions/records/records-config-schemas";
import { prepareDocumentConfigSchema } from "./actions/documents/document-step-schemas";
import { startTaskConfigSchema } from "./actions/tasks/start-task-config-schema";
import { handToScoreConfigSchema } from "./actions/score/hand-to-score-config-schema";
import type { AutomationActionName } from "./automation-kinds";

const SCHEMAS = {
  AI_REVIEW: { schema: aiReviewConfigSchema, problem: "The AI review settings are not valid. Check them and try again." },
  UPDATE_RECORDS_FROM_RESPONSE: { schema: updateRecordsConfigSchema, problem: "The record update settings are not valid. Check them and try again." },
  PROPOSE_COMPANY_UPDATE: { schema: companyUpdateConfigSchema, problem: "The company change settings are not valid. Add at least one field, each once." },
  PREPARE_DOCUMENT: { schema: prepareDocumentConfigSchema, problem: "The document settings are not valid. Choose a template, then try again." },
  START_TASK: { schema: startTaskConfigSchema, problem: "The task settings are not valid. Check the pipeline and the days until due, then try again." },
  HAND_TO_SCORE: { schema: handToScoreConfigSchema, problem: "The Score step settings are not valid. Choose what to hand to Score, and say what Score should do." },
} as const;

// The settings a step is saved with, checked for its action type.
export function parseStepConfig(actionType: AutomationActionName, config: Record<string, unknown>): Record<string, unknown> {
  const { schema, problem } = SCHEMAS[actionType];
  const parsed = schema.safeParse(config);
  if (!parsed.success) throw new ValidationError(problem);
  return parsed.data;
}
