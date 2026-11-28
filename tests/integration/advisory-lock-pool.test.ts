import "./load-test-env";
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it } from "vitest";

// M8: the lock must not hold a pooled connection while the job runs. With a pool of one, the job's own queries still run.
process.env.OAKPORTAL_DB_POOL_MAX = "1";

describe("withAdvisoryLock and the pool", () => {
  afterAll(async () => {
    const { db } = await import("@/lib/db/client");
    await db.$disconnect();
  });

  it("leaves the pool free for the job's own queries", async () => {
    const { db } = await import("@/lib/db/client");
    const { withAdvisoryLock } = await import("@/lib/jobs/with-advisory-lock");
    const result = await withAdvisoryLock("test-pool-" + randomBytes(4).toString("hex"), async () => {
      await db.workspace.count();
      return "done";
    });
    expect(result).toEqual({ ran: true, value: "done" });
  }, 8000);
});
