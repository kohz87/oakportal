import { describe, expect, it } from "vitest";
import type { HomeItem } from "./home-item";
import { matchScoreWork } from "./match-score-work";
import type { ScoreLinkFact, ScoreProposalFact } from "./score-work-types";

const ITEM: HomeItem = {
  id: "task-t1",
  source: "overdue-task",
  title: "Harbourline Logistics · Onboarding",
  context: "Late",
  href: "/tasks/t1",
  tone: "red",
  companyId: "c1",
  companyName: "Harbourline Logistics Pte. Ltd.",
  dayKey: null,
  pill: null,
  scoreDrafted: false,
};

const T0 = new Date("2026-11-25T09:00:00Z");
const T1 = new Date("2026-11-25T10:00:00Z");
const LINK: ScoreLinkFact = { id: "l1", jobId: "job_1", queueId: null, kind: "PIPELINE_STEP", resource: "tasks", resourceId: "t1", createdAt: T0 };

function proposal(over: Partial<ScoreProposalFact>): ScoreProposalFact {
  return {
    id: "p1", status: "PENDING", createdAt: T1, companyId: "c1", contactId: null, resourceId: null, resource: "communication",
    title: "Reminder", sourceName: "Score", changes: {}, ...over,
  };
}

describe("matchScoreWork", () => {
  it("is empty when nothing matches", () => {
    expect(matchScoreWork(ITEM, [], [])).toEqual({ openJob: false, draft: null });
  });
  it("finds an open job for the record", () => {
    expect(matchScoreWork(ITEM, [LINK], []).openJob).toBe(true);
    expect(matchScoreWork(ITEM, [{ ...LINK, resourceId: "other" }], []).openJob).toBe(false);
  });
  it("finds a pending draft about the same record", () => {
    expect(matchScoreWork(ITEM, [], [proposal({ resourceId: "t1" })]).draft?.id).toBe("p1");
    expect(matchScoreWork(ITEM, [], [proposal({ changes: { taskId: "t1" } })]).draft?.id).toBe("p1");
    expect(matchScoreWork(ITEM, [], [proposal({ changes: { companyId: "t1" } })]).draft).toBeNull();
  });
  it("finds a pending draft made after the hand-over for the same company", () => {
    expect(matchScoreWork(ITEM, [LINK], [proposal({})]).draft?.id).toBe("p1");
    expect(matchScoreWork(ITEM, [LINK], [proposal({ companyId: "c2" })]).draft).toBeNull();
  });
  it("ignores an unrelated proposal for the same company", () => {
    expect(matchScoreWork(ITEM, [], [proposal({})]).draft).toBeNull();
    const before = proposal({ createdAt: new Date("2026-11-25T08:00:00Z") });
    expect(matchScoreWork(ITEM, [LINK], [before]).draft).toBeNull();
    expect(matchScoreWork(ITEM, [LINK], [proposal({ resourceId: "other-record" })]).draft?.id).toBe("p1");
  });
  it("prefers the newest pending draft for the record", () => {
    const older = proposal({ id: "old", resourceId: "t1", createdAt: T0 });
    const newer = proposal({ id: "new", resourceId: "t1", createdAt: T1 });
    expect(matchScoreWork(ITEM, [], [newer, older]).draft?.id).toBe("new");
  });
  it("never matches a company-level row by company alone", () => {
    const row: HomeItem = { ...ITEM, id: "coverage-x", source: "coverage" };
    expect(matchScoreWork(row, [], [proposal({})]).draft).toBeNull();
  });
  it("closes the job once a proposal of any status arrives after it", () => {
    expect(matchScoreWork(ITEM, [LINK], [proposal({ status: "APPLIED" })])).toEqual({ openJob: false, draft: null });
    expect(matchScoreWork(ITEM, [LINK], [proposal({ createdAt: new Date("2026-11-25T08:00:00Z") })]).openJob).toBe(true);
  });
  it("a pending-approval row matches only its own proposal", () => {
    const row: HomeItem = { ...ITEM, id: "proposal-p1", source: "pending-approval" };
    expect(matchScoreWork(row, [], [proposal({ id: "p2" })]).draft).toBeNull();
    expect(matchScoreWork(row, [], [proposal({ id: "p1" })]).draft?.id).toBe("p1");
  });
});
