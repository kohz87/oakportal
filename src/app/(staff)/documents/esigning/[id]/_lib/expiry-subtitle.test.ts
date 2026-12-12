import { describe, expect, it } from "vitest";
import { expirySubtitle } from "./expiry-subtitle";

describe("expirySubtitle", () => {
  const now = new Date("2026-12-12T02:00:00Z");

  it("shows the exact cutoff with SGT once sent", () => {
    expect(expirySubtitle({ status: "SENT", expiryDays: 7, expiresAt: new Date("2026-12-15T06:00:00Z") }, now)).toBe("expires 15 Dec 2026, 14:00 SGT");
  });
  it("counts a draft's days from sending", () => {
    expect(expirySubtitle({ status: "DRAFT", expiryDays: 7, expiresAt: null }, now)).toBe("expires 7 days after sending");
  });
  it("says when a draft's fixed date has passed", () => {
    expect(expirySubtitle({ status: "DRAFT", expiryDays: null, expiresAt: new Date("2026-12-11T06:00:00Z") }, now)).toBe("expiry date 11 Dec 2026, 14:00 SGT has passed");
  });
  it("is empty with no expiry", () => {
    expect(expirySubtitle({ status: "DRAFT", expiryDays: null, expiresAt: null }, now)).toBeNull();
  });
});
