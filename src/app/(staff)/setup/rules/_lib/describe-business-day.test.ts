import { describe, expect, it } from "vitest";
import { describeBusinessDay } from "./describe-business-day";

describe("describeBusinessDay", () => {
  it("says none when no milestone moves its date", () => {
    expect(describeBusinessDay([{ businessDayAdjustment: "NONE" }])).toBe("None; a month end stays a month end");
    expect(describeBusinessDay([])).toBe("None; a month end stays a month end");
  });
  it("names each way a milestone moves its date once", () => {
    expect(describeBusinessDay([{ businessDayAdjustment: "NEXT" }, { businessDayAdjustment: "NEXT" }, { businessDayAdjustment: "PREVIOUS" }])).toBe(
      "Next business day, Previous business day",
    );
  });
});
