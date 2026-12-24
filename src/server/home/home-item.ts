import type { DeadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import type { ScoreLinkFact } from "./score-work-types";

// One row on a Home card. Every row has a title, a context line, a link and a tone.
export type HomeTone = "red" | "amber" | "blue" | "green" | "grey" | "violet";

// Where a row came from. Start here ranks the first six kinds in this order (see rank-start-here.ts).
export type HomeSource =
  | "overdue-deadline"
  | "overdue-task"
  | "attention-envelope"
  | "pending-approval"
  | "coverage-error"
  | "overdue-request"
  | "coverage"
  | "duplicate-charge"
  | "failed-batch"
  | "failed-extraction"
  | "failed-envelope"
  | "failed-connector"
  | "week-deadline"
  | "week-task";

export interface HomeItem {
  id: string;
  source: HomeSource;
  title: string;
  context: string;
  href: string;
  tone: HomeTone;
  companyId: string | null;
  companyName: string | null;
  // The day the row is about, "YYYY-MM-DD" in Singapore time. Null when it has none.
  dayKey: string | null;
  // Start here pill text, for example "Start here · 3 days late". Null on the other cards.
  pill: string | null;
  // True when Score drafted the row. The Score tag shows only while Score is connected.
  scoreDrafted: boolean;
  // Set when Score was given the row and nothing came back yet: the tag shows until Score says this job has ended.
  scoreJob?: ScoreLinkFact;
  // True on an attention envelope a signer declined (an expired one cannot be handed to Score).
  declined?: boolean;
  // True on the one row that stands for several Form C deadlines (shown on a dark grey mark).
  folded?: boolean;
  // Set on overdue deadline rows: the next step, which is not always filing it.
  nextAction?: DeadlineNextAction;
  // Set on deadline rows: what is due, so a row can name the filing first.
  filing?: { rule: string; periodKey: string | null; ruleCode: string | null };
}

export interface SectionResult {
  count: number;
  items: HomeItem[];
}
