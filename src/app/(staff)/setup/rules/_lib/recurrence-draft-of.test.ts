import { describe, expect, it } from "vitest";
import { recurrenceDraftOf } from "./recurrence-draft-of";

describe("recurrenceDraftOf", () => {
  it("reads a stored recurrence", () => {
    expect(recurrenceDraftOf({ schemaVersion: 1, kind: "CUSTOM", interval: 4, unit: "MONTH" })).toEqual({ kind: "CUSTOM", interval: "4" });
  });
  it("falls back to annual for an empty recurrence", () => {
    expect(recurrenceDraftOf({})).toEqual({ kind: "ANNUALLY", interval: "1" });
    expect(recurrenceDraftOf(null)).toEqual({ kind: "ANNUALLY", interval: "1" });
  });
});
