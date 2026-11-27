import { describe, expect, it } from "vitest";
import { billingScheduleOf } from "./billing-schedule";

describe("billingScheduleOf", () => {
  it("is scheduled with a fee line", () => {
    expect(billingScheduleOf(true, "REQUIRED")).toBe("SCHEDULED");
  });
  it("is not required when the service is marked as not billed", () => {
    expect(billingScheduleOf(false, "NOT_REQUIRED")).toBe("NOT_REQUIRED");
  });
  it("has no schedule otherwise", () => {
    expect(billingScheduleOf(false, "REQUIRED")).toBe("NONE");
  });
});
