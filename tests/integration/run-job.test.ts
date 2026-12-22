import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createTestWorkspace, type TestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";

let db: PrismaClient;
let registerJob: typeof import("@/lib/jobs/registry").registerJob;
let getJob: typeof import("@/lib/jobs/registry").getJob;
let runJob: typeof import("@/lib/jobs/run-job").runJob;
let withAdvisoryLock: typeof import("@/lib/jobs/with-advisory-lock").withAdvisoryLock;
let sweepStaleRuns: typeof import("@/lib/jobs/sweep-stale-runs").sweepStaleRuns;
let isAdvisoryLockHeld: typeof import("@/lib/jobs/is-advisory-lock-held").isAdvisoryLockHeld;
let advisoryLockKey: typeof import("@/lib/jobs/advisory-lock-key").advisoryLockKey;
let STALE_RUN_DETAIL: string;
let cleanupAuthJob: typeof import("@/lib/jobs/jobs/cleanup-auth").cleanupAuthJob;
let ws: TestWorkspace;
const suffix = randomBytes(4).toString("hex");

beforeAll(async () => {
  db = await loadTestDb();
  ({ registerJob, getJob } = await import("@/lib/jobs/registry"));
  ({ runJob } = await import("@/lib/jobs/run-job"));
  ({ withAdvisoryLock } = await import("@/lib/jobs/with-advisory-lock"));
  ({ sweepStaleRuns, STALE_RUN_DETAIL } = await import("@/lib/jobs/sweep-stale-runs"));
  ({ isAdvisoryLockHeld } = await import("@/lib/jobs/is-advisory-lock-held"));
  ({ advisoryLockKey } = await import("@/lib/jobs/advisory-lock-key"));
  ({ cleanupAuthJob } = await import("@/lib/jobs/jobs/cleanup-auth"));
  ws = await createTestWorkspace(db, "run-job");
});

afterAll(async () => {
  await deleteTestWorkspace(db, ws.workspaceId);
  await db.$disconnect();
});

describe("runJob", () => {
  it("records SUCCEEDED with the handler detail", async () => {
    const name = "test-ok-" + suffix;
    registerJob(name, "0 2 * * *", async () => "Posted 3 invoices for Kopi Lane Holdings");

    const outcome = await runJob(name, { workspaceId: ws.workspaceId });

    expect(outcome.status).toBe("SUCCEEDED");
    const row = await db.jobRun.findUniqueOrThrow({ where: { id: (outcome as { runId: string }).runId } });
    expect(row.name).toBe(name);
    expect(row.status).toBe("SUCCEEDED");
    expect(row.detail).toBe("Posted 3 invoices for Kopi Lane Holdings");
    expect(row.finishedAt).not.toBeNull();
  });

  it("records FAILED with the error message and does not throw", async () => {
    const name = "test-fail-" + suffix;
    registerJob(name, "*/15 * * * *", async () => {
      throw new Error("Bank feed timed out");
    });

    const outcome = await runJob(name, { workspaceId: ws.workspaceId });

    expect(outcome).toEqual({ status: "FAILED", runId: expect.any(String), detail: "Bank feed timed out" });
    const row = await db.jobRun.findUniqueOrThrow({ where: { id: (outcome as { runId: string }).runId } });
    expect(row.status).toBe("FAILED");
    expect(row.detail).toBe("Bank feed timed out");
  });

  it("skips an overlapping run of the same job without recording it", async () => {
    const name = "test-overlap-" + suffix;
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    registerJob(name, "0 * * * *", async () => {
      await gate;
      return "done";
    });

    const first = runJob(name, { workspaceId: ws.workspaceId });
    const second = await runJob(name, { workspaceId: ws.workspaceId });
    expect(second.status).toBe("SKIPPED");
    expect(second).toMatchObject({ skipped: true });

    release();
    const firstOutcome = await first;
    expect(firstOutcome.status).toBe("SUCCEEDED");
    const count = await db.jobRun.count({ where: { name, workspaceId: ws.workspaceId } });
    expect(count).toBe(1);
  });

  it("skips when another process holds the advisory lock", async () => {
    const name = "test-lock-" + suffix;
    registerJob(name, "0 * * * *", async () => "should not run");
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let markHeld: () => void = () => undefined;
    const held = new Promise<void>((resolve) => {
      markHeld = resolve;
    });
    const holder = withAdvisoryLock("job:" + name, async () => {
      markHeld();
      await gate;
    });
    await held;

    const outcome = await runJob(name, { workspaceId: ws.workspaceId });
    release();
    await holder;

    expect(outcome.status).toBe("SKIPPED");
    expect(await db.jobRun.count({ where: { name } })).toBe(0);
  });

  it("gives the handler a run id and logger", async () => {
    const name = "test-ctx-" + suffix;
    let seen = "";
    registerJob(name, "0 * * * *", async (ctx) => {
      ctx.log.info("working for Harbourline Logistics");
      seen = ctx.runId;
    });
    const outcome = await runJob(name, { workspaceId: ws.workspaceId });
    expect(outcome).toMatchObject({ status: "SUCCEEDED", runId: seen });
  });

  it("replaces a job re-registered with the same or a different cron", () => {
    const name = "test-rereg-" + suffix;
    registerJob(name, "5 4 * * *", async () => "one");
    expect(() => registerJob(name, "5 4 * * *", async () => "two")).not.toThrow();
    expect(() => registerJob(name, "6 4 * * *", async () => "three")).not.toThrow();
    expect(getJob(name)?.cronExpr).toBe("6 4 * * *");
  });

  it("sweeps stale RUNNING rows to FAILED and leaves recent ones", async () => {
    const name = "test-sweep-" + suffix;
    const old = await db.jobRun.create({
      data: { name, status: "RUNNING", startedAt: new Date(Date.now() - 5 * 3600 * 1000) },
    });
    const recent = await db.jobRun.create({ data: { name, status: "RUNNING" } });

    const count = await sweepStaleRuns();

    expect(count).toBeGreaterThanOrEqual(1);
    const oldRow = await db.jobRun.findUniqueOrThrow({ where: { id: old.id } });
    expect(oldRow.status).toBe("FAILED");
    expect(oldRow.detail).toBe(STALE_RUN_DETAIL);
    const recentRow = await db.jobRun.findUniqueOrThrow({ where: { id: recent.id } });
    expect(recentRow.status).toBe("RUNNING");
  });

  // The lock key is a signed 32-bit number: a negative one shows in pg_locks with classid 4294967295, so both signs are tried.
  it.each([["positive", 1], ["negative", -1]])("does not sweep a long RUNNING row while its job holds the advisory lock (%s key)", async (_label, sign) => {
    let name = "";
    for (let n = 0; name === ""; n += 1) {
      const candidate = "test-sweep-alive-" + suffix + "-" + n;
      if (Math.sign(advisoryLockKey("job:" + candidate)) === sign) name = candidate;
    }
    const old = await db.jobRun.create({
      data: { name, status: "RUNNING", startedAt: new Date(Date.now() - 5 * 3600 * 1000) },
    });

    expect(await isAdvisoryLockHeld("job:" + name)).toBe(false);
    const held = await withAdvisoryLock("job:" + name, async () => {
      const seen = await isAdvisoryLockHeld("job:" + name);
      await sweepStaleRuns();
      return { seen, status: (await db.jobRun.findUniqueOrThrow({ where: { id: old.id } })).status };
    });

    expect(held).toEqual({ ran: true, value: { seen: true, status: "RUNNING" } });
    expect(await isAdvisoryLockHeld("job:" + name)).toBe(false);
    await sweepStaleRuns();
    expect((await db.jobRun.findUniqueOrThrow({ where: { id: old.id } })).status).toBe("FAILED");
  });

  it("does not take a lock on another name for the lock of this one", async () => {
    const name = "job:test-other-" + suffix;
    const held = await withAdvisoryLock("job:test-held-" + suffix, async () => isAdvisoryLockHeld(name));
    expect(held).toEqual({ ran: true, value: false });
  });

  it("cleanup-auth deletes old rows only", async () => {
    const key = "cleanup-" + suffix;
    const day = 24 * 3600 * 1000;
    await db.authAttempt.createMany({
      data: [
        { key, at: new Date(Date.now() - 10 * day) },
        { key, at: new Date(Date.now() - 1 * day) },
      ],
    });

    await cleanupAuthJob();

    const left = await db.authAttempt.findMany({ where: { key } });
    expect(left).toHaveLength(1);
    expect(Date.now() - left[0].at.getTime()).toBeLessThan(2 * day);
  });

  it("cleanup-auth deletes job history older than 30 days only (DECISIONS 20)", async () => {
    const day = 24 * 3600 * 1000;
    const name = "job:test-history-" + suffix;
    await db.jobRun.createMany({
      data: [31, 29].map((age) => ({ name, status: "SUCCEEDED" as const, startedAt: new Date(Date.now() - age * day) })),
    });

    await cleanupAuthJob();

    const left = await db.jobRun.findMany({ where: { name } });
    expect(left).toHaveLength(1);
    expect(Date.now() - left[0].startedAt.getTime()).toBeLessThan(30 * day);
  });

  it("throws for a job that is not registered", async () => {
    await expect(runJob("test-missing-" + suffix)).rejects.toThrow(/No job named/);
  });
});
