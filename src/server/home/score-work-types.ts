// The facts about Score's work that Home reads once per page load, then matches to each row.
export interface ScoreLinkFact {
  id: string;
  jobId: string | null;
  queueId: string | null;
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
  contactId: string | null;
  resourceId: string | null;
  resource: string;
  title: string | null;
  sourceName: string;
  changes: unknown;
}

// What Score is doing for one row: an open job with nothing back yet, and/or a pending draft.
export interface ScoreWork {
  openJob: boolean;
  // The open job itself, so the card can ask Score how it stands.
  job?: ScoreLinkFact;
  draft: ScoreProposalFact | null;
}

// A job counts as open for this many hours; the link itself is never marked finished, so it also ends when a proposal arrives or when Score says so.
export const SCORE_JOB_OPEN_HOURS = 24;
