import { describe, expect, it } from "vitest";
import { parseWeekendDays } from "./parse-weekend-days";

describe("parseWeekendDays", () => {
  it("sorts and removes duplicates", () => {
    expect(parseWeekendDays(["6", "0", "6"])).toEqual([0, 6]);
  });
  it("drops values that are not weekday numbers", () => {
    expect(parseWeekendDays(["7", "x", "", "3"])).toEqual([3]);
  });
});
