import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HomeItem } from "@/server/home/home-item";
import type { StartHereScore } from "@/server/home/load-start-here-score";

const world = vi.hoisted(() => ({ state: null as string | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/score/load-score-work-states", () => ({ loadScoreWorkStates: async (_ctx: unknown, jobs: { id: string }[]) => new Map(jobs.map((job) => [job.id, world.state])) }));
vi.mock("./ScoreOfferBox", () => ({ ScoreOfferBox: () => <i>offer</i> }));
vi.mock("./ScorePlainBox", () => ({ ScorePlainBox: () => <i>plain steps</i> }));
vi.mock("./ScoreWorkingBox", () => ({ ScoreWorkingBox: ({ state }: { state: string | null }) => <i>{"with Score: " + state}</i> }));
import { ScoreWorkingBoxJob } from "./ScoreWorkingBoxJob";

const TARGET = { kind: "HAND_COMPANY" as const, resource: "companies" as const, resourceId: "c1" };
const shown = async (state: string | null, hoursOld: number, afterJob: "offer" | "manual" = "offer") => {
  world.state = state;
  const job = { ...TARGET, id: "l1", jobId: "job_1", queueId: null, createdAt: new Date(Date.now() - hoursOld * 3_600_000) };
  const score: StartHereScore = { state: "working", itemKey: "i1", target: TARGET, draft: null, job, afterJob };
  return renderToStaticMarkup(await ScoreWorkingBoxJob({ item: { id: "i1" } as HomeItem, score, job }));
};

beforeEach(() => {
  world.state = null;
});

describe("the Start here card while Score has a job", () => {
  it.each([1, 72])("gives the offer, or the plain steps, once the job has ended (%s hours old)", async (hours) => {
    expect(await shown("ended", hours)).toContain("offer");
    expect(await shown("ended", hours, "manual")).toContain("plain steps");
  });
  it.each(["queued", "working", "waiting"])("keeps the job for %s, however old", async (state) => {
    for (const hours of [1, 72]) expect(await shown(state, hours)).toContain("with Score: " + state);
  });
  it("keeps a job Score says nothing of for 24 hours, then offers Score again", async () => {
    expect(await shown(null, 23)).toContain("with Score: null");
    expect(await shown(null, 25)).toContain("offer");
  });
});
