// One question asked in the Ask Score window, with Score's answer once it has posted one (Markdown text).
export interface AskScoreTurn {
  id: string;
  question: string;
  answer: string | null;
  answeredAt: Date | null;
  /** How Score took the question: started right away (SENT) or queued behind an open job (QUEUED). */
  status: "SENT" | "QUEUED";
  /** "sending" while the call to Score is in flight, "failed" when Score did not take it; null once it did. */
  delivery: "sending" | "failed" | null;
  /** When the latest send started (a Retry starts it again); the window counts a stuck send from here. */
  sendingAt: Date | null;
  /** Why the send failed, in plain words, when it did. */
  failureReason: string | null;
  createdAt: Date;
  /** What Score says about the open question: in line, or waiting for a person there. Left out for anything else. */
  held?: "queued" | "waiting";
}

// What the window's load returns: the turns, and the server's clock when they were read. The window does all its age maths
// (stale after 15 minutes, queued behind an older question) with this, never with the browser's clock.
export interface AskScoreList {
  turns: AskScoreTurn[];
  now: Date;
}
