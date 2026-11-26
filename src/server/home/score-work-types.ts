// The facts about Score's work that Home reads once per page load, then matches to each row.
export interface ScoreLinkFact {
  kind: string;
  resource: string;
  resourceId: string | null;
  createdAt: Date;
}

export interface ScoreProposalFact {
  id: string;
  status: string;
  createdAt: Date;
  companyId: string | null;
  resourceId: string | null;
  resource: string;
  title: string | null;
  sourceName: string;
  changes: unknown;
}

// What Score is doing for one row: an open job with nothing back yet, and/or a pending draft.
export interface ScoreWork {
  openJob: boolean;
  draft: ScoreProposalFact | null;
}

// A job counts as open for this many hours; nothing marks a job link finished, so it also ends when a proposal arrives.
export const SCORE_JOB_OPEN_HOURS = 24;
