import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";

// The permission resource a trigger kind reads (ask has none of its own).
const RESOURCE_BY_KIND: Record<ScoreTriggerKindName, string> = {
  ASK_SCORE: "ask",
  HAND_COMPANY: "companies",
  OVERDUE_DEADLINES: "deadlines",
  DECLINED_ENVELOPE: "esigning",
  INTAKE_ITEM: "intake",
  PIPELINE_STEP: "tasks",
  VAULT_DOCUMENT: "vault",
};

export function resourceForKind(kind: ScoreTriggerKindName): string {
  return RESOURCE_BY_KIND[kind];
}
