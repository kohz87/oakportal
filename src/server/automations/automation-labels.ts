// Plain words for the automation screens and messages. Pure data: no server imports, so client components can use it too.
import type { AutomationActionName, AutomationTriggerName } from "./automation-kinds";

export const TRIGGER_LABEL: Record<AutomationTriggerName, string> = {
  FORM_SUBMITTED: "A form response is submitted",
  ENVELOPE_COMPLETED: "A signing is completed",
  DOCUMENT_FINALISED: "A document is finalised",
  COMPANY_CREATED: "A company is created",
};

// The sentence after "When": "When a response to Incorporation form is submitted".
export const TRIGGER_WHEN: Record<AutomationTriggerName, string> = {
  FORM_SUBMITTED: "a response is submitted",
  ENVELOPE_COMPLETED: "a signing is completed",
  DOCUMENT_FINALISED: "a document is finalised",
  COMPANY_CREATED: "a company is created",
};

export const ACTION_LABEL: Record<AutomationActionName, string> = {
  AI_REVIEW: "AI review",
  UPDATE_RECORDS_FROM_RESPONSE: "Update records from the response",
  PROPOSE_COMPANY_UPDATE: "Suggest company changes",
  PREPARE_DOCUMENT: "Prepare a document",
  START_TASK: "Start a task",
  HAND_TO_SCORE: "Hand to Score",
};

// Which trigger a step can follow. AI review is only for a submitted response.
export const ACTION_TRIGGERS: Record<AutomationActionName, readonly AutomationTriggerName[]> = {
  AI_REVIEW: ["FORM_SUBMITTED"],
  UPDATE_RECORDS_FROM_RESPONSE: ["FORM_SUBMITTED"],
  PROPOSE_COMPANY_UPDATE: ["ENVELOPE_COMPLETED"],
  PREPARE_DOCUMENT: ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "COMPANY_CREATED"],
  START_TASK: ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"],
  HAND_TO_SCORE: ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"],
};

export const STATUS_LABEL = {
  DRAFT: "Draft",
  ENABLED: "On",
  PAUSED: "Paused",
  ARCHIVED: "Archived",
} as const;

// What the owner must be allowed to do, in plain words, for the list of problems when turning one on.
export const PERMISSION_PLAIN: Record<string, string> = {
  "forms:read": "see forms and their answers",
  "forms:update": "change forms",
  "intake:approve": "approve intake items",
  "generation:create": "make documents",
  "generation:update": "make document PDFs",
  "templates:read": "read document templates",
  "companies:read": "read companies",
  "tasks:create": "create tasks",
  "companies:update": "change companies",
  "contacts:update": "change contacts",
  "contacts:read": "see contacts",
  "intake:read": "see intake items",
  "tasks:read": "see tasks",
  "vault:read": "see vault documents",
};
