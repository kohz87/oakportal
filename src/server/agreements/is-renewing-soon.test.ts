import { describe, expect, it } from "vitest";
import { RENEWING_SOON_DAYS, isRenewingSoon } from "./is-renewing-soon";

describe("isRenewingSoon", () => {
  const today = "2026-12-11";
  it("counts today and the 60th day ahead", () => {
    expect(isRenewingSoon("2026-12-11", today)).toBe(true);
    expect(isRenewingSoon("2027-02-09", today)).toBe(true);
  });
  it("does not count the 61st day ahead", () => {
    expect(isRenewingSoon("2027-02-10", today)).toBe(false);
  });
  it("does not count a term that has already run out", () => {
    expect(isRenewingSoon("2026-12-10", today)).toBe(false);
  });
  it("does not count an agreement with no renewal day", () => {
    expect(isRenewingSoon(null, today)).toBe(false);
  });
  it("looks 60 days ahead", () => {
    expect(RENEWING_SOON_DAYS).toBe(60);
  });
});
