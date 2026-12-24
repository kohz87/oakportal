import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import type { ScoreWorkState } from "@/lib/score/score-work-state";

vi.mock("@/app/(staff)/_home/HomeAskScoreButton", () => ({ HomeAskScoreButton: () => null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/score/load-score-work-states", () => ({ loadScoreWorkStates: async () => new Map() }));
vi.mock("@/server/score/list-score-jobs", () => ({ listScoreJobs: async () => [] }));
vi.mock("@/server/score/load-open-score-jobs", () => ({ loadOpenScoreJobs: async () => [] }));
vi.mock("./home/HomeManualButton", () => ({ HomeManualButton: () => null }));
vi.mock("@/components/shell/ask-score/ScoreMarkdown", () => ({ ScoreMarkdown: ({ text }: { text: string }) => text }));

import { HomeScoreStrip } from "@/app/(staff)/_home/HomeScoreStrip";
import { QuestionHistoryList } from "@/app/(staff)/score/questions/_components/QuestionHistoryList";
import { QuestionHistorySlot } from "@/app/(staff)/score/questions/_components/QuestionHistorySlot";
import { ScoreWorkingBox } from "./home/ScoreWorkingBox";
import { ScoreWorkingSlot } from "./ScoreWorkingSlot";
import { ScoreWorkingStrip } from "./ScoreWorkingStrip";

const SENT = new Date("2026-12-24T02:00:00Z");
const job = (state: ScoreWorkState | null | undefined, id = "j1"): ScoreJobView => ({
  id, kind: "HAND_COMPANY", resource: "companies", resourceId: "c1", status: "SENT", jobId: "job_1", queueId: null, question: null, createdAt: SENT, answered: false, state,
});
const WORDS: [ScoreWorkState, string][] = [["queued", "Waiting its turn"], ["working", "Working on it"], ["waiting", "Waiting for a person in Score"]];

describe("Score's work with its real state", () => {
  const box = (state: ScoreWorkState | null) => renderToStaticMarkup(<ScoreWorkingBox target={null} itemKey="k" state={state} sentAt={SENT} />);
  it.each(WORDS)("says %s as %s on a record page, on Home and on the card", (state, words) => {
    for (const html of [renderToStaticMarkup(<ScoreWorkingStrip jobs={[job(state)]} />), renderToStaticMarkup(<HomeScoreStrip jobs={[job(state)]} />), box(state)]) expect(html).toContain(words);
  });
  it.each([null, undefined])("says only that it was sent, and when, for %s: never that Score works on it", (state) => {
    for (const html of [renderToStaticMarkup(<ScoreWorkingStrip jobs={[job(state)]} />), renderToStaticMarkup(<HomeScoreStrip jobs={[job(state)]} />), box(null)]) {
      expect(html).toContain("Sent to Score 24 Dec 2026, 10:00");
      expect(html).not.toMatch(/working|started|preparing/i);
    }
  });
  it("leaves an ended job out of both strips", () => {
    expect(renderToStaticMarkup(<ScoreWorkingStrip jobs={[job("ended")]} />)).toBe("");
    const home = renderToStaticMarkup(<HomeScoreStrip jobs={[job("ended")]} />);
    expect(home).toContain("Nothing right now");
    expect(home).not.toContain("Hand a company");
  });
  it("says Finished in Earlier questions, and Answered where there is an answer", () => {
    const row = { question: "Q", answeredAt: null, status: "SENT" as const, notSent: false, createdAt: SENT };
    const rows = [{ ...row, id: "a", answer: null }, { ...row, id: "b", answer: "Three." }, { ...row, id: "c", answer: null }];
    const html = renderToStaticMarkup(<QuestionHistoryList rows={rows} states={new Map([["a", "ended" as const]])} />);
    for (const words of ["Finished", "Answered", "Sent to Score"]) expect(html).toContain(words);
  });
  it("starts anew for another record, search or page, so the old one is not kept while Score is asked", () => {
    const strip = (resourceId: string) => ScoreWorkingSlot({ resource: "intake", resourceId }).key;
    expect(strip("a")).not.toBe(strip("b"));
    expect(strip("a")).toBe(strip("a"));
    const view = (text: string) => ScoreWorkingSlot({ resource: "deadlines", view: text }).key;
    expect(view("/deadlines?view=table")).not.toBe(view("/deadlines?view=calendar"));
    const keys = [["", 1], ["", 2], ["agm", 1]].map(([q, page]) => QuestionHistorySlot({ rows: [], q: q as string, page: page as number }).key);
    expect(new Set(keys).size).toBe(3);
  });
});
