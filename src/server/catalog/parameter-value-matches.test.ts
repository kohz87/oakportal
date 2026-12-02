import { describe, expect, it } from "vitest";
import { parameterValueMatches } from "./parameter-value-matches";

const date = { key: "start", type: "DATE", validation: null };

describe("parameterValueMatches for a date", () => {
  it("accepts a real day and refuses a made-up one without throwing", () => {
    expect(parameterValueMatches(date, "2026-12-01")).toBe(true);
    expect(() => parameterValueMatches(date, "2026-13-45")).not.toThrow();
    expect(parameterValueMatches(date, "2026-13-45")).toBe(false);
    expect(parameterValueMatches(date, "2026-02-30")).toBe(false);
  });
});
