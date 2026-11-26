import type { ScoreTriggerKindName } from "./trigger-kinds";

// One job link for the "Score is working on" strip and the Ask Score history.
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
}
