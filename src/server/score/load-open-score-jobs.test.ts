import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { ScoreJobView } from "@/lib/score/score-job-view";
import { loadOpenScoreJobs } from "./load-open-score-jobs";

const world = vi.hoisted(() => ({ asked: [] as string[], enabled: true, slow: false }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ scoreTrigger: { findMany: async () => (world.enabled ? [{ kind: "HAND_COMPANY", triggerUrl: "http://127.0.0.1:8740/hooks/t", secretEncrypted: "s" }] : []) } }) }));
vi.mock("@/lib/crypto/decrypt-text", () => ({ decryptText: () => "open" }));
vi.mock("@/lib/score/ask-work-state", () => ({
  SCORE_WORK_TIMEOUT_MS: 60,
  askWorkState: async ({ workId, timeoutMs }: { workId: string; timeoutMs: number }) => {
    world.asked.push(workId);
    if (world.slow) await new Promise((resolve) => setTimeout(resolve, timeoutMs + 200));
    const state = workId.split("_")[0]!;
    return state === "none" ? null : state;
  },
}));

const NOW = new Date("2026-12-24T04:00:00Z");
const ctx = { actor: "person", userId: "u1", workspaceId: "w1" } as unknown as Ctx;
let next = 0;
// Jobs one minute apart, the newest first, each with the state Score would give.
const jobs = (states: string[], hoursOld = 0): ScoreJobView[] =>
  states.map((state, index) => ({
    id: "l" + ++next, kind: "HAND_COMPANY", resource: "companies", resourceId: "c1", status: "SENT", jobId: state + "_" + next, queueId: null, question: null, answered: false,
    createdAt: new Date(NOW.getTime() - hoursOld * 3_600_000 - index * 60_000),
  }));
const many = (count: number, state: string) => Array.from({ length: count }, () => state);

beforeEach(() => Object.assign(world, { asked: [], enabled: true, slow: false }));

describe("the jobs a strip shows", () => {
  it("finds the older one that waits for a person behind newer ones that ended", async () => {
    const open = await loadOpenScoreJobs(ctx, jobs([...many(12, "ended"), "waiting"], 72), NOW);
    expect(open.map((job) => job.state)).toEqual(["waiting"]);
  });
  it("asks only about as many as it has places for, and shows at most 10, the newest first", async () => {
    const all = jobs(many(30, "working"));
    expect((await loadOpenScoreJobs(ctx, all, NOW)).map((job) => job.id)).toEqual(all.slice(0, 10).map((job) => job.id));
    expect(world.asked).toHaveLength(10);
    world.asked = [];
    // Two of the first ten ended: two more are asked about, not ten.
    await loadOpenScoreJobs(ctx, jobs(["ended", "ended", ...many(28, "queued")]), NOW);
    expect(world.asked).toHaveLength(12);
  });
  it("shows a job of Score once, however many links lead to it, and every link that has no job yet", async () => {
    const [first, ...rest] = jobs(many(12, "waiting"));
    const same = rest.map((job) => ({ ...job, jobId: first!.jobId }));
    const bare = jobs(["none", "none"]).map((job) => ({ ...job, jobId: null }));
    expect((await loadOpenScoreJobs(ctx, [first!, ...same, ...bare], NOW)).map((job) => job.id)).toEqual([first!.id, ...bare.map((job) => job.id)]);
  });
  it("drops a job without a state after 24 hours, and keeps one with a state however old", async () => {
    const all = [...jobs(["none"], 23), ...jobs(["none", "queued"], 25)];
    expect((await loadOpenScoreJobs(ctx, all, NOW)).map((job) => job.state)).toEqual([null, "queued"]);
  });
  it("stops asking a Score that does not tell after 20 jobs", async () => {
    expect(await loadOpenScoreJobs(ctx, jobs(many(50, "none"), 30), NOW)).toEqual([]);
    expect(world.asked).toHaveLength(20);
  });
  it("finds the one that waits behind ten old ones Score does not know", async () => {
    expect((await loadOpenScoreJobs(ctx, jobs([...many(10, "none"), "waiting"], 30), NOW)).map((job) => job.state)).toEqual(["waiting"]);
  });
  it("keeps an ended job away once the trigger is off, and shows the recent others as sent", async () => {
    const all = [...jobs(["ended"]), ...jobs(["waiting"])];
    await loadOpenScoreJobs(ctx, all, NOW);
    world.enabled = false;
    expect((await loadOpenScoreJobs(ctx, all, NOW)).map((job) => [job.id, job.state])).toEqual([[all[1]!.id, null]]);
  });
  it("is done within the time of one question however many rounds there are, and shows recent jobs as sent", async () => {
    world.slow = true;
    const start = Date.now();
    const open = await loadOpenScoreJobs(ctx, jobs(many(50, "ended")), NOW);
    expect(Date.now() - start).toBeLessThan(200);
    expect(open).toHaveLength(10);
    expect(open.every((job) => job.state === null)).toBe(true);
  });
});
