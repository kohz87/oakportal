import { describe, expect, it } from "vitest";
import { scopeAgeText } from "./scope-age-text";

const day = (iso: string) => new Date(iso + "T04:00:00Z");
const base = { version: 5, at: day("2026-12-03"), agreedVersion: 2, agreedAt: day("2026-12-02"), takenAt: day("2026-11-01") };

describe("scopeAgeText", () => {
  it("says both versions, their dates and the days between", () => {
    expect(scopeAgeText(base)).toBe("The agreement has version 2, published 2 Dec 2026. Setup has version 5, published 3 Dec 2026: 1 day later.");
    expect(scopeAgeText({ ...base, at: base.agreedAt })).toContain(": the same day.");
    expect(scopeAgeText({ ...base, at: day("2026-11-30") })).toContain(": 2 days earlier.");
  });
  it("goes by the day the service was added when the agreed version was not kept", () => {
    expect(scopeAgeText({ ...base, agreedAt: null })).toBe("The agreement has version 2, put on it 1 Nov 2026. Setup has version 5, published 3 Dec 2026: 32 days later.");
  });
});
