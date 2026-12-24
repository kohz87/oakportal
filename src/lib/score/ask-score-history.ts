// One question in the Earlier questions page and in the exports: the person's own Ask Score question with Score's answer, hidden ones included.
export interface AskScoreHistoryRow {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  /** How Score took the question: started right away (SENT) or queued behind an open job (QUEUED). */
  status: "SENT" | "QUEUED";
  /** True when the question never reached Score (the send failed). */
  notSent: boolean;
  /** The ids Score gave the question, so the page can ask how it stands. Not read for the downloads. */
  jobId?: string | null;
  queueId?: string | null;
  createdAt: Date;
}

// One page of the history, newest first. `page` is the page actually returned (a page past the end is pulled back to the last one).
export interface AskScoreHistoryPage {
  rows: AskScoreHistoryRow[];
  total: number;
  page: number;
  pageCount: number;
}

// Rows per page on the Earlier questions page.
export const ASK_SCORE_HISTORY_PAGE_SIZE = 25;

// The most rows one export holds, the same cap as the audit log export.
export const ASK_SCORE_EXPORT_LIMIT = 5000;
