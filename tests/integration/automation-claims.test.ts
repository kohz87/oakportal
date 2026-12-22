import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { claimStepRuns } from "@/server/automations/run/claim-step-runs";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";

// Made-up data only.
let workspaceId = "";
let ownerId = "";
let blockedWorkspaceId = "";
const PAST = new Date(Date.now() - 60 * 60 * 1000);

beforeAll(async () => {
  const ws = await makeWorkspace("ZZ UX TEST automation claims");
  workspaceId = ws.id;
  ownerId = (await makeUser({ name: "ZZ UX TEST member" })).id;
});

afterAll(async () => {
  if (workspaceId) await deleteTestWorkspace(db, workspaceId);
  if (blockedWorkspaceId) await deleteTestWorkspace(db, blockedWorkspaceId);
});

// One automation with one step-run per run; each run has its own event (the pair of event and automation is unique).
async function seedRuns(count: number, tag: string) {
  const automation = await db.automation.create({
    data: { workspaceId, name: "ZZ UX TEST claim " + tag, trigger: "COMPANY_CREATED", conditions: {}, status: "ENABLED", ownerUserId: ownerId, createdById: ownerId, enabledAt: PAST },
  });
  const stepIds: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const event = await db.automationEvent.create({
      data: { workspaceId, trigger: "COMPANY_CREATED", eventKey: "company:ZZ_" + tag + "_" + i, subjectId: "ZZ_" + tag + "_" + i, actorType: "SYSTEM", actorName: "ZZ UX TEST" },
    });
    const run = await db.automationRun.create({
      data: { workspaceId, automationId: automation.id, eventId: event.id, automationRevision: 1, definition: {}, facts: {}, status: "RUNNING" },
    });
    const step = await db.automationStepRun.create({
      data: { workspaceId, runId: run.id, position: 1, actionType: "AI_REVIEW", effectKey: "ZZ" + tag + i, availableAt: PAST },
    });
    stepIds.push(step.id);
  }
  return stepIds;
}

describe("claim SQL for automation step runs", () => {
  it("two concurrent claims never take the same row", async () => {
    const ids = await seedRuns(8, "CONCURRENT");
    const ctx = makeSystemCtx(workspaceId, "ZZ UX TEST claimer", []);
    const [first, second] = await Promise.all([claimStepRuns(ctx, new Date(), 8), claimStepRuns(ctx, new Date(), 8)]);
    const taken = [...first, ...second].map((row) => row.id);
    expect(new Set(taken).size).toBe(taken.length);
    expect(taken.every((id) => ids.includes(id))).toBe(true);
    expect(taken.length).toBe(ids.length);
  });

  it("an expired lease is taken over once, and a live lease is not", async () => {
    const [stepId] = await seedRuns(1, "LEASE");
    await db.automationStepRun.updateMany({
      where: { id: stepId },
      data: { status: "PROCESSING", claimToken: "00000000-0000-4000-8000-000000000001", leaseExpiresAt: new Date(Date.now() - 1000), attempts: 1 },
    });
    const ctx = makeSystemCtx(workspaceId, "ZZ UX TEST claimer", []);
    const [a, b] = await Promise.all([claimStepRuns(ctx, new Date(), 5), claimStepRuns(ctx, new Date(), 5)]);
    const takenBy = [...a, ...b].filter((row) => row.id === stepId);
    expect(takenBy).toHaveLength(1);
    expect(takenBy[0]!.attempts).toBe(2);
    // The new lease is live now, so a later claim does not take it again.
    const later = await claimStepRuns(ctx, new Date(), 5);
    expect(later.some((row) => row.id === stepId)).toBe(false);
  });

  it("finds a runnable step behind more than a hundred blocked ones, and leaves a later step for its time", async () => {
    blockedWorkspaceId = (await makeWorkspace("ZZ UX TEST automation blocked")).id;
    const ws = blockedWorkspaceId;
    const automation = await db.automation.create({
      data: { workspaceId: ws, name: "ZZ UX TEST blocked", trigger: "COMPANY_CREATED", conditions: {}, status: "ENABLED", ownerUserId: ownerId, createdById: ownerId, enabledAt: PAST },
    });
    const ids = Array.from({ length: 103 }, (_, i) => String(i).padStart(3, "0"));
    await db.automationEvent.createMany({
      data: ids.map((i) => ({ id: "ZZev" + ws + i, workspaceId: ws, trigger: "COMPANY_CREATED" as const, eventKey: "company:ZZ_b" + i, subjectId: "ZZ_b" + i, actorType: "SYSTEM" as const, actorName: "ZZ UX TEST" })),
    });
    await db.automationRun.createMany({
      data: ids.map((i) => ({ id: "ZZrun" + ws + i, workspaceId: ws, automationId: automation.id, eventId: "ZZev" + ws + i, automationRevision: 1, definition: {}, facts: {} })),
    });
    const step = (i: string, position: number, extra: Record<string, unknown>) => ({
      workspaceId: ws, runId: "ZZrun" + ws + i, position, actionType: "AI_REVIEW" as const, effectKey: "ZZb" + i + "_" + position, availableAt: PAST, ...extra,
    });
    await db.automationStepRun.createMany({
      data: ids.slice(0, 101).flatMap((i) => [step(i, 1, { status: "NEEDS_ATTENTION" }), step(i, 2, {})]),
    });
    await db.automationStepRun.createMany({ data: [step(ids[101]!, 1, { availableAt: new Date() }), step(ids[102]!, 1, { availableAt: new Date(Date.now() + 10 * 60 * 1000) })] });

    const taken = await claimStepRuns(makeSystemCtx(ws, "ZZ UX TEST claimer", []), new Date(Date.now() + 1000));
    expect(taken.map((row) => row.runId)).toEqual(["ZZrun" + ws + ids[101]]);
  });
});
