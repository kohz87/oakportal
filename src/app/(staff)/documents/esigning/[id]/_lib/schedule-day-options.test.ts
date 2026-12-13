import { describe, expect, it } from "vitest";
import { scheduleDayOptions } from "./schedule-day-options";

describe("scheduleDayOptions", () => {
  it("offers Off and the choices", () => {
    expect(scheduleDayOptions([1, 2, 3], null).map((o) => (typeof o === "string" ? o : o.label))).toEqual(["Off", "1 day", "2 days", "3 days"]);
  });

  it("adds a current value that is not a choice, in order", () => {
    const labels = scheduleDayOptions([1, 2, 3, 5], 4).map((o) => (typeof o === "string" ? o : o.label));
    expect(labels).toEqual(["Off", "1 day", "2 days", "3 days", "4 days", "5 days"]);
  });
});
