import { describe, expect, it } from "vitest";
import { findMissingPlaceholders } from "./find-missing-placeholders";

describe("findMissingPlaceholders", () => {
  it("returns keys that are absent, null or blank, in nested or flat data", () => {
    const data = { company: { name: "Kopi Lane Holdings", uen: "  ", issuedCapital: null }, "meeting.venue": "Boardroom" };
    expect(findMissingPlaceholders(["company.name", "company.uen", "company.issuedCapital", "meeting.venue", "x.y"], data)).toEqual([
      "company.uen",
      "company.issuedCapital",
      "x.y",
    ]);
  });

  it("returns nothing when every key has a value", () => {
    expect(findMissingPlaceholders(["a"], { a: "x" })).toEqual([]);
  });
});
