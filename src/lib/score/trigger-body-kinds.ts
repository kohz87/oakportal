import type { ScoreTriggerKindName } from "./trigger-kinds";

// The "kind" word every trigger body carries, so one Score trigger can serve several kinds of work and the template can
// branch on it. It comes from the trigger kind through this fixed map; it is never an ID number or anything typed by a person.
export const SCORE_BODY_KINDS: Record<ScoreTriggerKindName, string> = {
  ASK_SCORE: "ask",
  HAND_COMPANY: "hand_company",
  OVERDUE_DEADLINES: "overdue_deadlines",
  DECLINED_ENVELOPE: "declined_envelope",
  INTAKE_ITEM: "intake_item",
  PIPELINE_STEP: "pipeline_step",
  VAULT_DOCUMENT: "vault_document",
};
