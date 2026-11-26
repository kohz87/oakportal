import { describe, expect, it } from "vitest";
import { parseFormSettings } from "./form-settings";

describe("parseFormSettings", () => {
  it("defaults to accepting responses with saving on, and ignores malformed values", () => {
    expect(parseFormSettings(null)).toEqual({ acceptingResponses: true, closesAt: null, saveAndContinue: true });
    expect(parseFormSettings({ acceptingResponses: "yes", closesAt: "not a date" })).toEqual({
      acceptingResponses: true,
      closesAt: null,
      saveAndContinue: true,
    });
  });

  it("reads a closing time and the save switch", () => {
    const parsed = parseFormSettings({ closesAt: "2026-12-01T00:00:00Z", saveAndContinue: false });
    expect(parsed.closesAt?.toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(parsed.saveAndContinue).toBe(false);
  });
});
