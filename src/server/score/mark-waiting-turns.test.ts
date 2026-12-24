import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { markWaitingTurns } from "./mark-waiting-turns";

const world = vi.hoisted(() => ({ reads: [] as string[][], states: {} as Record<string, string | null> }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    scoreJobLink: {
      findMany: async ({ where }: { where: { id: { in: string[] } } }) => {
        world.reads.push(where.id.in);
        return where.id.in.map((id) => ({ id, kind: "ASK_SCORE", jobId: "job_" + id, queueId: null }));
      },
    },
  }),
}));
vi.mock("./load-score-work-states", () => ({
  loadScoreWorkStates: async (_ctx: Ctx, jobs: { id: string }[]) => new Map(jobs.map((job) => [job.id, world.states[job.id] ?? null])),
}));

const ctx = { actor: "person", userId: "u1", workspaceId: "w1" } as unknown as Ctx;
const turn = (id: string, over: Partial<AskScoreTurn> = {}): AskScoreTurn => ({ id, question: "Q", answer: null, answeredAt: null, createdAt: new Date(0), status: "SENT", delivery: null, sendingAt: null, failureReason: null, ...over });

beforeEach(() => {
  Object.assign(world, { reads: [], states: {} });
});

describe("markWaitingTurns", () => {
  it("marks only the questions in line or waiting for a person, and keeps the order", async () => {
    world.states = { a: "working", b: "waiting", c: null, d: "queued", e: "ended" };
    const marked = await markWaitingTurns(ctx, ["a", "b", "c", "d", "e"].map((id) => turn(id)));
    expect(marked).toEqual([turn("a"), turn("b", { held: "waiting" }), turn("c"), turn("d", { held: "queued" }), turn("e")]);
  });

  it("asks about no question that is answered, on its way or not sent, and reads nothing when none is open", async () => {
    world.states = { a: "waiting", b: "waiting", c: "waiting" };
    const turns = [turn("a", { answer: "Done" }), turn("b", { delivery: "sending" }), turn("c", { delivery: "failed" })];
    expect(await markWaitingTurns(ctx, turns)).toEqual(turns);
    expect(world.reads).toEqual([]);
  });
});
