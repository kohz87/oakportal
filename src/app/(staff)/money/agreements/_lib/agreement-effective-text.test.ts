import { describe, expect, it } from "vitest";
import { agreementEffectiveText } from "./agreement-effective-text";

describe("agreementEffectiveText", () => {
  it("uses the date set on the agreement over the activation time", () => {
    expect(agreementEffectiveText({ effectiveDate: "2026-11-17", activatedAt: "2026-11-17T16:30:00.000Z" })).toBe("17 Nov 2026");
  });

  it("falls back to the activation day, then to on signing", () => {
    expect(agreementEffectiveText({ effectiveDate: null, activatedAt: "2026-11-18T02:00:00.000Z" })).toBe("18 Nov 2026");
    expect(agreementEffectiveText({ effectiveDate: null, activatedAt: null })).toBe("On signing");
  });
});
