import { describe, expect, it } from "vitest";
import { computeWaitTarget } from "./compute-wait-target";

const day = (key: string) => new Date(key + "T00:00:00Z");

describe("computeWaitTarget", () => {
  it("uses the set date by default", () => {
    expect(computeWaitTarget({ date: "2026-12-01" }, null, null)).toBe("2026-12-01");
    expect(computeWaitTarget({ mode: "DATE" }, null, null)).toBeNull();
  });

  it("moves the deadline's due date by the offset, falling back to the task's due date", () => {
    expect(computeWaitTarget({ mode: "DUE_DATE", offsetDays: -7 }, day("2026-12-31"), day("2026-12-10"))).toBe("2026-12-03");
    expect(computeWaitTarget({ mode: "DUE_DATE", offsetDays: 2 }, day("2026-12-31"), null)).toBe("2027-01-02");
    expect(computeWaitTarget({ mode: "DUE_DATE" }, null, null)).toBeNull();
  });
});
