import { SCORE_TRIGGER_LABELS, type ScoreTriggerKindName } from "@/lib/score/trigger-kinds";
import type { ScoreTriggerView } from "./score-trigger-view";

// Drops the secret: only what Setup shows is returned.
export function toTriggerView(row: {
  kind: ScoreTriggerKindName;
  triggerUrl: string;
  enabled: boolean;
  lastCalledAt: Date | null;
  lastStatus: string | null;
}): ScoreTriggerView {
  return {
    kind: row.kind,
    label: SCORE_TRIGGER_LABELS[row.kind],
    configured: true,
    triggerUrl: row.triggerUrl,
    enabled: row.enabled,
    lastCalledAt: row.lastCalledAt,
    lastStatus: row.lastStatus,
  };
}
