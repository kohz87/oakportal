import { describe, expect, it } from "vitest";
import { readGeneratedFilters } from "./read-generated-filters";

describe("readGeneratedFilters", () => {
  it("reads a known status and trims the search", () => {
    expect(readGeneratedFilters({ status: "FINALIZED", q: "  Kopi " })).toEqual({ status: "FINALIZED", q: "Kopi" });
  });

  it("cuts a very long search instead of dropping the status with it", () => {
    const filters = readGeneratedFilters({ status: "DRAFT", q: "x".repeat(500) });
    expect(filters.status).toBe("DRAFT");
    expect(filters.q).toHaveLength(120);
  });

  it("falls back to everything for unknown statuses", () => {
    expect(readGeneratedFilters({ status: "DELETED" })).toEqual({ status: "all", q: "" });
    expect(readGeneratedFilters({})).toEqual({ status: "all", q: "" });
  });
});

