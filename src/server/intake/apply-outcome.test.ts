import { describe, expect, it } from "vitest";
import { applyOutcome } from "./apply-outcome";

describe("applyOutcome", () => {
  it("is APPLIED when every accepted field was applied", () => {
    expect(applyOutcome(3, 3)).toBe("APPLIED");
  });

  it("is PARTIAL when some accepted fields were applied", () => {
    expect(applyOutcome(3, 1)).toBe("PARTIAL");
  });

  it("is NOTHING when no field was applied", () => {
    expect(applyOutcome(2, 0)).toBe("NOTHING");
  });
});
