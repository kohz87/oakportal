import { describe, expect, it } from "vitest";
import { draftLifetimeDays } from "./draft-lifetime-days";

describe("draftLifetimeDays", () => {
  it("keeps 30 days for a form without a drafts section", () => {
    expect(draftLifetimeDays(null)).toBe(30);
    expect(draftLifetimeDays({})).toBe(30);
    expect(draftLifetimeDays({ saveAndContinue: true })).toBe(30);
    expect(draftLifetimeDays({ drafts: "x" })).toBe(30);
  });

  it("keeps 30 days when the drafts section has no number (the save-for-later switch writes one like that)", () => {
    expect(draftLifetimeDays({ drafts: {} })).toBe(30);
    expect(draftLifetimeDays({ drafts: { enabled: true } })).toBe(30);
    expect(draftLifetimeDays({ drafts: { enabled: false, autoDeleteDays: null } })).toBe(30);
  });

  it("reads the stored days", () => {
    expect(draftLifetimeDays({ drafts: { autoDeleteDays: 5 } })).toBe(5);
    expect(draftLifetimeDays({ drafts: { autoDeleteDays: "7" } })).toBe(7);
  });

  it("clamps the days to 1 to 365, and reads junk as the default", () => {
    expect(draftLifetimeDays({ drafts: { autoDeleteDays: 0 } })).toBe(1);
    expect(draftLifetimeDays({ drafts: { autoDeleteDays: 999 } })).toBe(365);
    expect(draftLifetimeDays({ drafts: { autoDeleteDays: "abc" } })).toBe(14);
  });
});
