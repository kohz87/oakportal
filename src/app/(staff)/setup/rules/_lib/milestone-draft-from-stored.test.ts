import { describe, expect, it } from "vitest";
import { milestoneDraftFromStored } from "./milestone-draft-from-stored";

describe("milestoneDraftFromStored", () => {
  it("shows a simple rule in the simple fields", () => {
    const draft = milestoneDraftFromStored({
      milestoneKey: "agm", name: "AGM", description: null, type: "STATUTORY",
      businessDayAdjustment: "NEXT", isActive: true, dateExpression: { kind: "DAY_OF_MONTH", day: 12 },
    });
    expect(draft).toMatchObject({ key: "agm", description: "", mode: "simple", businessDayAdjustment: "NEXT" });
    expect(draft.simple.day).toBe("12");
  });
  it("keeps an advanced rule as JSON", () => {
    const draft = milestoneDraftFromStored({
      milestoneKey: "x", name: "X", description: "d", type: "CLIENT", businessDayAdjustment: "NONE", isActive: false,
      dateExpression: { kind: "COALESCE", candidates: [] },
    });
    expect(draft.mode).toBe("json");
    expect(JSON.parse(draft.json)).toEqual({ kind: "COALESCE", candidates: [] });
  });
});
