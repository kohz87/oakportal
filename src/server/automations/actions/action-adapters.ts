import type { AutomationActionName } from "../automation-kinds";
import type { AutomationActionAdapter } from "./action-adapter";
import { runAiReviewStep } from "./ai-review/run-ai-review-step";
import { runProposeCompanyStep } from "./records/run-propose-company-step";
import { runUpdateRecordsStep } from "./records/run-update-records-step";
import { runPrepareDocumentStep } from "./documents/run-prepare-document-step";
import { runStartTaskStep } from "./tasks/run-start-task-step";
import { runHandToScoreStep } from "./score/run-hand-to-score-step";

// The action for each step type.
export const ACTION_ADAPTERS: Record<AutomationActionName, AutomationActionAdapter> = {
  AI_REVIEW: runAiReviewStep,
  UPDATE_RECORDS_FROM_RESPONSE: runUpdateRecordsStep,
  PROPOSE_COMPANY_UPDATE: runProposeCompanyStep,
  PREPARE_DOCUMENT: runPrepareDocumentStep,
  START_TASK: runStartTaskStep,
  HAND_TO_SCORE: runHandToScoreStep,
};
