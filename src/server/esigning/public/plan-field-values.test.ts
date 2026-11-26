import { describe, expect, it } from "vitest";
import { planFieldValues } from "./plan-field-values";

describe("planFieldValues", () => {
  it("fills the date and signature and takes text answers", () => {
    const plan = planFieldValues(
      [
        { id: "s", type: "SIGNATURE", required: true, label: null },
        { id: "d", type: "DATE_SIGNED", required: true, label: null },
        { id: "n", type: "NAME", required: true, label: "Name" },
      ],
      { n: "  Mei Ling Tan " },
      "25 Nov 2026",
      true,
    );
    expect(plan.ok).toBe(true);
    if (plan.ok) {
      expect(plan.writes).toContainEqual({ fieldId: "s", value: null, usesSignature: true });
      expect(plan.writes).toContainEqual({ fieldId: "d", value: "25 Nov 2026", usesSignature: false });
      expect(plan.writes).toContainEqual({ fieldId: "n", value: "Mei Ling Tan", usesSignature: false });
    }
  });
  it("reports a missing required answer and a missing signature", () => {
    const plan = planFieldValues(
      [{ id: "s", type: "SIGNATURE", required: true, label: null }, { id: "n", type: "NAME", required: true, label: "Name" }],
      {},
      "25 Nov 2026",
      false,
    );
    expect(plan.ok).toBe(false);
    if (!plan.ok) {
      expect(plan.fieldErrors.s).toEqual(["Draw or type your signature."]);
      expect(plan.fieldErrors.n).toEqual(["Name is required."]);
    }
  });
});
