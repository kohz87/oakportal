import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";
import { loadScoreWorkStates } from "./load-score-work-states";

const world = vi.hoisted(() => ({ triggers: [] as object[], where: undefined as unknown, reads: 0, asked: [] as { workId: string; triggerUrl: string; secret: string }[], fail: false, busy: 0, most: 0 }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({
    scoreTrigger: {
      findMany: async ({ where }: { where: unknown }) => {
        world.reads += 1;
        world.where = where;
        if (world.fail) throw new Error("database down");
        return world.triggers;
      },
    },
  }),
}));
vi.mock("@/lib/crypto/decrypt-text", () => ({
  decryptText: (sealed: string) => {
    if (sealed === "broken") throw new Error("altered");
    return "open:" + sealed;
  },
}));
vi.mock("@/lib/score/ask-work-state", () => ({
  SCORE_WORK_TIMEOUT_MS: 2_000,
  askWorkState: async (input: { workId: string; triggerUrl: string; secret: string }) => {
    world.asked.push(input);
    world.busy += 1;
    world.most = Math.max(world.most, world.busy);
    if (input.workId.startsWith("slow")) await new Promise((resolve) => setTimeout(resolve, 5));
    world.busy -= 1;
    return input.workId.startsWith("gone") ? null : input.workId.startsWith("over") ? "ended" : "working";
  },
}));

const ctx = { actor: "person", userId: "u1", workspaceId: "w1" } as unknown as Ctx;
let next = 0;
const job = (over: object = {}) => ({ id: "link" + ++next, kind: "HAND_COMPANY", jobId: "job_" + next, queueId: null, answered: false, ...over });

beforeEach(() => {
  Object.assign(world, { triggers: [{ kind: "HAND_COMPANY", triggerUrl: "http://127.0.0.1:8740/hooks/t", secretEncrypted: "s" }], where: undefined, reads: 0, asked: [], fail: false, busy: 0, most: 0 });
});

describe("loadScoreWorkStates", () => {
  it("asks with the kind's own address and secret, by job id or else by queue id", async () => {
    const [a, b] = [job(), job({ jobId: null, queueId: "queue_9" })];
    const states = await loadScoreWorkStates(ctx, [a, b]);
    expect([states.get(a.id), states.get(b.id)]).toEqual(["working", "working"]);
    expect(world.asked).toEqual([
      { triggerUrl: "http://127.0.0.1:8740/hooks/t", secret: "open:s", workId: a.jobId, timeoutMs: expect.any(Number) },
      { triggerUrl: "http://127.0.0.1:8740/hooks/t", secret: "open:s", workId: "queue_9", timeoutMs: expect.any(Number) },
    ]);
    expect(world.where).toEqual({ enabled: true });
  });
  it("counts an answered question as ended without asking or reading anything", async () => {
    const answered = job({ kind: "ASK_SCORE", answered: true });
    expect((await loadScoreWorkStates(ctx, [answered])).get(answered.id)).toBe("ended");
    expect([world.reads, world.asked.length]).toEqual([0, 0]);
  });
  it("says nothing for a job with no id, a trigger that is off, a secret that cannot be read and a Score that does not know it", async () => {
    world.triggers.push({ kind: "VAULT_DOCUMENT", triggerUrl: "http://127.0.0.1:8740/hooks/v", secretEncrypted: "broken" });
    const jobs = [job({ jobId: null }), job({ kind: "INTAKE_ITEM" }), job({ kind: "VAULT_DOCUMENT" }), job({ jobId: "gone_1" })];
    const states = await loadScoreWorkStates(ctx, jobs);
    expect(jobs.map((each) => states.get(each.id))).toEqual([null, null, null, null]);
  });
  it("never throws, and never asks for an agent", async () => {
    world.fail = true;
    const one = job();
    expect((await loadScoreWorkStates(ctx, [one])).get(one.id)).toBeNull();
    world.fail = false;
    expect((await loadScoreWorkStates({ ...ctx, actor: "agent" } as Ctx, [job()])).size).toBe(1);
    expect(world.asked).toEqual([]);
  });
  it("asks again for a question that was sent again under the same link", async () => {
    const one = job();
    await loadScoreWorkStates(ctx, [one]);
    await loadScoreWorkStates(ctx, [one]);
    await loadScoreWorkStates(ctx, [{ ...one, jobId: "job_again" }]);
    expect(world.asked.map((input) => input.workId)).toEqual([one.jobId, "job_again"]);
  });
  it("remembers that a job ended also when its trigger is switched off", async () => {
    const one = job({ jobId: "over_1" });
    expect((await loadScoreWorkStates(ctx, [one])).get(one.id)).toBe("ended");
    world.triggers = [];
    expect((await loadScoreWorkStates(ctx, [one])).get(one.id)).toBe("ended");
    expect(world.asked).toHaveLength(1);
  });
  it("asks once about a job that two records link to, but never shares an answer between workspaces", async () => {
    const [a, b] = [job({ jobId: "shared_1" }), job({ jobId: "shared_1" })];
    expect([...(await loadScoreWorkStates(ctx, [a, b])).values()]).toEqual(["working", "working"]);
    expect(world.asked).toHaveLength(1);
    await loadScoreWorkStates({ ...ctx, workspaceId: "w2" } as Ctx, [a]);
    expect(world.asked).toHaveLength(2);
  });
  it("has at most 10 questions under way at a time, over all pages", async () => {
    const page = () => loadScoreWorkStates(ctx, Array.from({ length: 25 }, (_, index) => job({ jobId: "slow_" + next + "_" + index })));
    const states = await Promise.all([page(), page()]);
    expect(states.flatMap((each) => [...each.values()]).every((state) => state === "working")).toBe(true);
    expect([world.asked.length, world.most]).toEqual([50, 10]);
  });
});
