import type { AutomationActionName, AutomationTriggerName } from "../automation-kinds";

// Things an action can create, and things that start a trigger, in one vocabulary. The loop guard needs the two sides never to meet: an action
// must never create something a trigger listens for. action-produces.test.ts checks every pair. Adding an action that produces a trigger
// source must fail that test.
export type LoopKind =
  | "proposal"
  | "generatedDocument"
  | "task"
  | "scoreJobLink"
  | "aiReview"
  | "formSubmission"
  | "envelopeCompleted"
  | "documentFinalised"
  | "companyCreated";

export const ACTION_PRODUCES: Record<AutomationActionName, readonly LoopKind[]> = {
  AI_REVIEW: ["aiReview"],
  UPDATE_RECORDS_FROM_RESPONSE: ["proposal"],
  PROPOSE_COMPANY_UPDATE: ["proposal"],
  PREPARE_DOCUMENT: ["generatedDocument"],
  START_TASK: ["task"],
  HAND_TO_SCORE: ["scoreJobLink"],
};

export const TRIGGER_SOURCES: Record<AutomationTriggerName, readonly LoopKind[]> = {
  FORM_SUBMITTED: ["formSubmission"],
  ENVELOPE_COMPLETED: ["envelopeCompleted"],
  DOCUMENT_FINALISED: ["documentFinalised"],
  COMPANY_CREATED: ["companyCreated"],
};
