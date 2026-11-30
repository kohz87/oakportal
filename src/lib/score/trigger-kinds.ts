// The seven Score trigger kinds. Setup shows one row per kind; the Prisma enum ScoreTriggerKind has the same values.
export const SCORE_TRIGGER_KINDS = [
  "ASK_SCORE",
  "HAND_COMPANY",
  "OVERDUE_DEADLINES",
  "DECLINED_ENVELOPE",
  "INTAKE_ITEM",
  "PIPELINE_STEP",
  "VAULT_DOCUMENT",
] as const;

// The kinds that share the one "Oakportal work" Score trigger. Ask Score keeps its own trigger so questions never wait
// behind work. VAULT_DOCUMENT is a work kind too: the work template has a branch for it.
export const SCORE_WORK_KINDS = ["HAND_COMPANY", "OVERDUE_DEADLINES", "DECLINED_ENVELOPE", "INTAKE_ITEM", "PIPELINE_STEP", "VAULT_DOCUMENT"] as const;

export type ScoreTriggerKindName = (typeof SCORE_TRIGGER_KINDS)[number];

export const SCORE_TRIGGER_LABELS: Record<ScoreTriggerKindName, string> = {
  ASK_SCORE: "Ask Score",
  HAND_COMPANY: "Hand a company to Score",
  OVERDUE_DEADLINES: "Overdue deadlines",
  DECLINED_ENVELOPE: "Declined envelope",
  INTAKE_ITEM: "Intake item",
  PIPELINE_STEP: "Pipeline step",
  VAULT_DOCUMENT: "Vault document",
};
