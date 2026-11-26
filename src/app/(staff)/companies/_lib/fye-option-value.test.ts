import { describe, expect, it } from "vitest";
import { fyeOptionValue } from "./fye-option-value";

describe("fyeOptionValue", () => {
  it("writes month-day", () => {
    expect(fyeOptionValue(31, 12)).toBe("12-31");
    expect(fyeOptionValue(1, 1)).toBe("1-1");
  });
});
