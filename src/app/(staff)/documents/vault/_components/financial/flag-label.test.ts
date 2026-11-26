import { describe, expect, it } from "vitest";
import { flagLabel } from "./flag-label";

describe("flagLabel", () => {
  it("states each finding in money", () => {
    expect(flagLabel({ code: "TOTAL_MISMATCH", position: null, differenceCents: "552" })).toBe(
      "The total differs from subtotal plus tax by S$5.52.",
    );
    expect(flagLabel({ code: "LINE_AMOUNT_MISMATCH", position: 2, differenceCents: "-500" })).toBe(
      "Line 2 amount is -S$5.00 away from quantity times unit price.",
    );
  });
});
