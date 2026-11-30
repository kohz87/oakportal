// One question asked in the Ask Score window, with Score's answer once it has posted one (Markdown text).
export interface AskScoreTurn {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  /** How Score took the question: started right away (SENT) or queued behind an open job (QUEUED). */
  status: "SENT" | "QUEUED";
  createdAt: Date;
}

// What the window's load returns: the turns, and the server's clock when they were read. The window does all its age maths
// (stale after 15 minutes, queued behind an older question) with this, never with the browser's clock.
export interface AskScoreList {
  turns: AskScoreTurn[];
  now: Date;
}
