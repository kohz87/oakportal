import type { ScoreWorkState } from "./score-work-state";
import type { ScoreTriggerKindName } from "./trigger-kinds";

// One job link for the "With Score" strips (Home and record pages).
export interface ScoreJobView {
  id: string;
  kind: ScoreTriggerKindName;
  resource: string;
  resourceId: string | null;
  status: "SENT" | "QUEUED";
  jobId: string | null;
  queueId: string | null;
  question: string | null;
  createdAt: Date;
  /** An Ask Score question that has its answer. */
  answered: boolean;
  /** How it stands in Score, once asked; null or missing when Score did not say. */
  state?: ScoreWorkState | null;
}
