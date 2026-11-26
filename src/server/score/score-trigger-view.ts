import type { ScoreTriggerKindName } from "@/lib/score/trigger-kinds";

// A trigger as Setup shows it. The secret is never part of this view.
export interface ScoreTriggerView {
  kind: ScoreTriggerKindName;
  label: string;
  configured: boolean;
  triggerUrl: string;
  enabled: boolean;
  lastCalledAt: Date | null;
  lastStatus: string | null;
}
