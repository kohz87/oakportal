import { describe, expect, it } from "vitest";
import { firstParam } from "./first-param";

describe("firstParam", () => {
  it("returns a single value as it is", () => {
    expect(firstParam("ACTIVE")).toBe("ACTIVE");
  });
  it("returns the first of a repeated value", () => {
    expect(firstParam(["ACTIVE", "DORMANT"])).toBe("ACTIVE");
  });
  it("returns undefined when absent", () => {
    expect(firstParam(undefined)).toBeUndefined();
    expect(firstParam([])).toBeUndefined();
  });
});
