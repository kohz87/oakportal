import { describe, expect, it } from "vitest";
import { percentToHundredths } from "./percent-to-hundredths";
import { shareholdingTotalMessage } from "./shareholding-total-message";

describe("percentToHundredths", () => {
  it("reads text, numbers and blanks without drift", () => {
    expect(percentToHundredths("25.5")).toBe(2550);
    expect(percentToHundredths(33.33)).toBe(3333);
    expect(percentToHundredths("0.29")).toBe(29);
    for (const blank of [null, undefined, "", "abc"]) expect(percentToHundredths(blank)).toBe(0);
  });
});

describe("shareholdingTotalMessage", () => {
  it("is null while the total stays at or under 100", () => {
    expect(shareholdingTotalMessage("60", "40")).toBeNull();
    expect(shareholdingTotalMessage("33.33", "33.33")).toBeNull();
    expect(shareholdingTotalMessage("0", "")).toBeNull();
    expect(shareholdingTotalMessage(null, null)).toBeNull();
  });
  it("names the new total, the others' holding and the room left", () => {
    expect(shareholdingTotalMessage("80", "30")).toBe(
      "Shareholdings would total 110%. The other current shareholders already hold 80%, so this holding can be at most 20%.",
    );
  });
  it("catches a cent over 100", () => {
    expect(shareholdingTotalMessage("99.99", "0.02")).toContain("100.01%");
  });
});
