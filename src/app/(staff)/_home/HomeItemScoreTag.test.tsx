import { isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { HomeItem } from "@/server/home/home-item";
import { tagScoreItems } from "@/server/home/tag-score-items";

const world = vi.hoisted(() => ({ state: null as string | null }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => ({}) }));
vi.mock("@/server/score/load-score-work-states", () => ({ loadScoreWorkStates: async (_ctx: unknown, jobs: { id: string }[]) => new Map(jobs.map((job) => [job.id, world.state])) }));

import { HomeItemScoreTag } from "./HomeItemScoreTag";
import { HomeJobScoreTag } from "./HomeJobScoreTag";

const JOB = { id: "l1", jobId: "job_1", queueId: null, kind: "HAND_COMPANY", resource: "companies", resourceId: "c1", createdAt: new Date() };
const ITEM = { id: "i1", scoreDrafted: false } as HomeItem;
const DRAFT = { id: "p1" } as never;

beforeEach(() => {
  world.state = null;
});

describe("the Score tag of a Home row", () => {
  it("is there at once for a draft, and never while Score is not connected", () => {
    const [item] = tagScoreItems([ITEM], new Map([["i1", { openJob: true, job: JOB, draft: DRAFT }]]));
    expect(renderToStaticMarkup(<HomeItemScoreTag item={item!} connected />)).toContain("Score");
    expect(renderToStaticMarkup(<HomeItemScoreTag item={item!} connected={false} />)).toBe("");
  });
  it("does not hold up the page for a job: it is drawn behind its own Suspense", () => {
    const [item] = tagScoreItems([ITEM], new Map([["i1", { openJob: true, job: JOB, draft: null }]]));
    expect(item).toMatchObject({ scoreDrafted: false, scoreJob: JOB });
    const tag = HomeItemScoreTag({ item: item!, connected: true });
    expect(isValidElement(tag) && tag.key).toBe("l1");
    expect(HomeItemScoreTag({ item: ITEM, connected: true })).toBeNull();
  });
  it.each(["queued", "working", "waiting", null])("stays while Score says %s", async (state) => {
    world.state = state;
    expect(await HomeJobScoreTag({ job: JOB })).not.toBeNull();
  });
  it("goes once Score says the job has ended", async () => {
    world.state = "ended";
    expect(await HomeJobScoreTag({ job: JOB })).toBeNull();
  });
});
