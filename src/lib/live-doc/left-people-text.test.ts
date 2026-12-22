import { describe, expect, it } from "vitest";
import { leftPeopleText } from "./left-people-text";

describe("leftPeopleText", () => {
  it("names each person once, and says nothing when nobody left", () => {
    expect(leftPeopleText([])).toBe("");
    expect(leftPeopleText(["ZZ Tan", "ZZ Tan"])).toBe("ZZ Tan is no longer listed for this company, so they were taken out of this letter.");
    expect(leftPeopleText(["ZZ Tan", "ZZ Lim", "ZZ Ong"])).toBe("ZZ Tan, ZZ Lim and ZZ Ong are no longer listed for this company, so they were taken out of this letter.");
  });
});
