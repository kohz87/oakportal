// What Score says about a job it was given: "waiting" means it waits for a person in Score.
export const SCORE_WORK_STATES = ["queued", "working", "waiting", "ended"] as const;
export type ScoreWorkState = (typeof SCORE_WORK_STATES)[number];

// One job Score was given, as much as is needed to ask about it.
export interface ScoreWorkRef {
  /** The ScoreJobLink id. */
  id: string;
  kind: string;
  jobId: string | null;
  queueId: string | null;
  /** An Ask Score question that has its answer: ended, without asking. */
  answered: boolean;
}
