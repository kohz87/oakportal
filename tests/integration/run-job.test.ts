import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { createTestWorkspace, type TestWorkspace } from "./support/create-test-workspace";
import { deleteTestWorkspace } from "./support/delete-test-workspace";
import { loadTestDb } from "./support/test-db";

let db: PrismaClient;
let registerJob: typeof import("@/lib/jobs/registry").registerJob;
let runJob: typeof import("@/lib/jobs/run-job").runJob;
let ws: TestWorkspace;
const suffix = randomBytes(4).toString("hex");

beforeAll(async () => {
  db = await loadTestDb();
  ({ registerJob } = await import("@/lib/jobs/registry"));
  ({ runJob } = await import("@/lib/jobs/run-job"));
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

    release();
    const firstOutcome = await first;
    expect(firstOutcome.status).toBe("SUCCEEDED");
    const count = await db.jobRun.count({ where: { name, workspaceId: ws.workspaceId } });
    expect(count).toBe(1);
  });

  it("throws for a job that is not registered", async () => {
    await expect(runJob("test-missing-" + suffix)).rejects.toThrow(/No job named/);
  });
});
