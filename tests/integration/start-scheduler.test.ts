import "./load-test-env";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";

// The scheduler keeps a module-level "started" flag, so each case loads a fresh copy of the module.
type Task = { stop: () => void };

const savedEnabled = process.env.SCHEDULER_ENABLED;

async function freshScheduler() {
  vi.resetModules();
  const start = await import("@/lib/jobs/start-scheduler");
  const registry = await import("@/lib/jobs/registry");
  return { startScheduler: start.startScheduler, SCHEDULER_TIME_ZONE: start.SCHEDULER_TIME_ZONE, registry };
}

function stopAll(tasks: Task[]) {
  for (const task of tasks) task.stop();
}

beforeEach(() => {
  delete process.env.SCHEDULER_ENABLED;
});

afterEach(() => {
  if (savedEnabled === undefined) delete process.env.SCHEDULER_ENABLED;
  else process.env.SCHEDULER_ENABLED = savedEnabled;
});

afterAll(async () => {
  await db.$disconnect();
});

describe("startScheduler", () => {
  it("schedules nothing and registers no job when SCHEDULER_ENABLED is unset", async () => {
    const { startScheduler, registry } = await freshScheduler();
    expect(startScheduler()).toEqual([]);
    expect(registry.getRegisteredJobs()).toEqual([]);
  });

  it("stays off for any value other than the exact string true", async () => {
    for (const value of ["1", "yes", "TRUE", "false", ""]) {
      process.env.SCHEDULER_ENABLED = value;
      const { startScheduler, registry } = await freshScheduler();
      expect(startScheduler()).toEqual([]);
      expect(registry.getRegisteredJobs()).toEqual([]);
    }
  });

  it("registers the core jobs and schedules each one in Singapore time", async () => {
    process.env.SCHEDULER_ENABLED = "true";
    const { startScheduler, registry, SCHEDULER_TIME_ZONE } = await freshScheduler();
    const tasks = startScheduler() as Task[];
    try {
      const jobs = registry.getRegisteredJobs();
      expect(SCHEDULER_TIME_ZONE).toBe("Asia/Singapore");
      expect(jobs.length).toBeGreaterThanOrEqual(10);
      expect(tasks).toHaveLength(jobs.length);
      expect(jobs.map((job) => job.name)).toEqual(expect.arrayContaining(["cleanup-auth", "bin-purge", "workspace-backups"]));
      for (const task of tasks) expect(typeof task.stop).toBe("function");
    } finally {
      stopAll(tasks);
    }
  });

  it("is idempotent: a second call in the same process schedules nothing more", async () => {
    process.env.SCHEDULER_ENABLED = "true";
    const { startScheduler } = await freshScheduler();
    const first = startScheduler() as Task[];
    try {
      expect(first.length).toBeGreaterThan(0);
      expect(startScheduler()).toEqual([]);
    } finally {
      stopAll(first);
    }
  });
});
