import { describe, expect, it } from "vitest";
import { screeningStatus, type ScreeningFacts } from "./screening-status";

const result = (checkedOn: string, outcome: ScreeningFacts["outcome"], decision: ScreeningFacts["decision"] = null, createdAt = checkedOn): ScreeningFacts => ({ checkedOn, createdAt, outcome, decision });

describe("how a contact stands after their screening results", () => {
  it("without a result it is not run, never clear", () => {
    expect(screeningStatus([])).toBe("Not run");
  });
  it("an open possible match is never shown as clear, whatever was checked after it", () => {
    const open = result("2026-01-02", "POSSIBLE_MATCH");
    const later = result("2026-12-31", "CLEAR");
    expect(screeningStatus([open, later])).toBe("Possible match");
    expect(screeningStatus([later, open])).toBe("Possible match");
  });
  it("one that was ruled out is clear, and one that was confirmed is a match", () => {
    expect(screeningStatus([result("2026-01-02", "POSSIBLE_MATCH", "RULED_OUT")])).toBe("Clear");
    expect(screeningStatus([result("2026-01-02", "CLEAR"), result("2026-03-02", "POSSIBLE_MATCH", "CONFIRMED")])).toBe("Match");
  });
  it("the newest check counts, and of one day the one recorded last", () => {
    expect(screeningStatus([result("2026-03-02", "POSSIBLE_MATCH", "CONFIRMED"), result("2026-04-02", "CLEAR")])).toBe("Clear");
    expect(screeningStatus([result("2026-04-02", "POSSIBLE_MATCH", "CONFIRMED", "2026-04-02T09"), result("2026-04-02", "CLEAR", null, "2026-04-02T08")])).toBe("Match");
  });
});
