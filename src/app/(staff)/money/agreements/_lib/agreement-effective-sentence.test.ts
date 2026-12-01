import { describe, expect, it } from "vitest";
import { agreementEffectiveSentence } from "./agreement-effective-sentence";

const now = new Date("2026-12-01T04:00:00.000Z");

describe("agreementEffectiveSentence", () => {
  it("reads since a past date, from the set date first", () => {
    expect(agreementEffectiveSentence({ effectiveDate: "2026-11-17", activatedAt: "2026-11-18T02:00:00.000Z" }, now)).toBe("Effective since 17 Nov 2026.");
  });

  it("falls back to the activation day", () => {
    expect(agreementEffectiveSentence({ effectiveDate: null, activatedAt: "2026-11-18T02:00:00.000Z" }, now)).toBe("Effective since 18 Nov 2026.");
  });

  it("reads takes effect for a future date", () => {
    expect(agreementEffectiveSentence({ effectiveDate: "2027-01-05", activatedAt: "2026-11-18T02:00:00.000Z" }, now)).toBe("Takes effect on 5 Jan 2027.");
  });

  it("never reads Effective since On signing", () => {
    expect(agreementEffectiveSentence({ effectiveDate: null, activatedAt: null }, now)).toBe("Effective from signing.");
  });
});
