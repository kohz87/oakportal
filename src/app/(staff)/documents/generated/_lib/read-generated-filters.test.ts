import { describe, expect, it } from "vitest";
import { readGeneratedFilters } from "./read-generated-filters";

describe("readGeneratedFilters", () => {
  it("reads a known status and trims the search", () => {
    expect(readGeneratedFilters({ status: "FINALIZED", q: "  Kopi " })).toEqual({ status: "FINALIZED", q: "Kopi" });
  });

  it("reads the batch of the wizard run", () => {
    expect(readGeneratedFilters({ batch: "b1" })).toEqual({ status: "all", q: "", batchId: "b1" });
    expect(readGeneratedFilters({ batch: "" })).toEqual({ status: "all", q: "" });
  });

  it("falls back to everything for unknown statuses", () => {
    expect(readGeneratedFilters({ status: "DELETED" })).toEqual({ status: "all", q: "" });
    expect(readGeneratedFilters({})).toEqual({ status: "all", q: "" });
  });
});

