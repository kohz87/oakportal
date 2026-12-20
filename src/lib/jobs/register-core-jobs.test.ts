import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db/client", () => ({ db: {} }));

import { jobLabel } from "./job-label";
import { registerCoreJobs } from "./register-core-jobs";
import { getJob } from "./registry";

describe("registerCoreJobs", () => {
  it("registers the ACRA sync daily at 04:40 and gives it a label", () => {
    registerCoreJobs();
    registerCoreJobs();
    expect(getJob("acra-sync")?.cronExpr).toBe("40 4 * * *");
    expect(jobLabel("acra-sync")).toBe("ACRA records sync");
  });
});
