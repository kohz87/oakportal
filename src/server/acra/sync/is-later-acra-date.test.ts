import { describe, expect, it } from "vitest";
import { isLaterAcraDate } from "./is-later-acra-date";
import { readAcraIsoDate } from "./read-acra-iso-date";

describe("isLaterAcraDate", () => {
  it("moves a date only forward", () => {
    expect(isLaterAcraDate("2027-06-30", new Date("2026-06-30T00:00:00Z"))).toBe(true);
    expect(isLaterAcraDate("2026-06-30", new Date("2026-06-30T00:00:00Z"))).toBe(false);
    expect(isLaterAcraDate("2025-06-30", new Date("2026-06-30T00:00:00Z"))).toBe(false);
  });

  it("takes any real date when the company has none", () => {
    expect(isLaterAcraDate("2027-06-30", null)).toBe(true);
  });
});

describe("readAcraIsoDate", () => {
  it("accepts only YYYY-MM-DD", () => {
    expect(readAcraIsoDate(" 2027-06-30 ")).toBe("2027-06-30");
    expect(readAcraIsoDate("na")).toBeNull();
    expect(readAcraIsoDate("30/06/2027")).toBeNull();
    expect(readAcraIsoDate("")).toBeNull();
    expect(readAcraIsoDate(null)).toBeNull();
  });
});
