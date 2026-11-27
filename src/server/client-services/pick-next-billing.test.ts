import { describe, expect, it } from "vitest";
import { pickNextBilling } from "./pick-next-billing";

describe("pickNextBilling", () => {
  it("picks the earliest open occurrence", () => {
    const next = pickNextBilling(
      [
        { status: "BILLED", dayKey: "2026-01-05" },
        { status: "OPEN", dayKey: "2026-12-31" },
        { status: "OPEN", dayKey: "2026-12-01" },
      ],
      "2026-11-27",
    );
    expect(next).toEqual({ dayKey: "2026-12-01", status: "OPEN" });
  });
  it("marks a past open occurrence overdue", () => {
    expect(pickNextBilling([{ status: "OPEN", dayKey: "2026-10-01" }], "2026-11-27")).toEqual({ dayKey: "2026-10-01", status: "OVERDUE" });
  });
  it("is null when nothing is open", () => {
    expect(pickNextBilling([{ status: "WAIVED", dayKey: "2026-10-01" }], "2026-11-27")).toBeNull();
    expect(pickNextBilling([], "2026-11-27")).toBeNull();
  });
});
