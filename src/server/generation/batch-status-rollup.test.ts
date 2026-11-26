import { describe, expect, it } from "vitest";
import { rollupBatchStatus } from "./batch-status-rollup";

describe("rollupBatchStatus", () => {
  it("moves from DRAFT to PARTIAL to COMPLETED as items generate", () => {
    expect(rollupBatchStatus(["NOT_STARTED", "NOT_STARTED"])).toBe("DRAFT");
    expect(rollupBatchStatus(["GENERATED", "FAILED"])).toBe("PARTIAL");
    expect(rollupBatchStatus(["GENERATED", "GENERATED"])).toBe("COMPLETED");
    expect(rollupBatchStatus([])).toBe("DRAFT");
  });
});

