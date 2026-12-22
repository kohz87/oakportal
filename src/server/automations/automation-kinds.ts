// The trigger and action vocabularies, as plain literal unions. They match the Prisma enums in prisma/schema/automation.prisma
// (a test reads that file and compares), so the code does not need the generated enum values at runtime.
export const AUTOMATION_TRIGGERS = ["FORM_SUBMITTED", "ENVELOPE_COMPLETED", "DOCUMENT_FINALISED", "COMPANY_CREATED"] as const;
export type AutomationTriggerName = (typeof AUTOMATION_TRIGGERS)[number];

export const AUTOMATION_ACTION_TYPES = [
  "AI_REVIEW",
  "UPDATE_RECORDS_FROM_RESPONSE",
  "PROPOSE_COMPANY_UPDATE",
  "PREPARE_DOCUMENT",
  "START_TASK",
  "HAND_TO_SCORE",
] as const;
export type AutomationActionName = (typeof AUTOMATION_ACTION_TYPES)[number];
