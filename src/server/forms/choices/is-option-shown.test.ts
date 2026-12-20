import { describe, expect, it } from "vitest";
import { isOptionShown } from "./is-option-shown";

const FIELDS = [{ key: "pick", condition: null }, { key: "note", condition: null }];

describe("isOptionShown", () => {
  it("no condition is shown", () => {
    expect(isOptionShown({ condition: null }, {}, FIELDS)).toBe(true);
  });

  it("a simple equals rule follows the answer", () => {
    const condition = { fieldKey: "pick", operator: "equals", value: "yes" };
    expect(isOptionShown({ condition }, { pick: "yes" }, FIELDS)).toBe(true);
    expect(isOptionShown({ condition }, { pick: "no" }, FIELDS)).toBe(false);
  });

  it("an Oakcloud operator rule (not_empty) is read", () => {
    const condition = { fieldKey: "note", operator: "not_empty" };
    expect(isOptionShown({ condition }, { note: "text" }, FIELDS)).toBe(true);
    expect(isOptionShown({ condition }, { note: "" }, FIELDS)).toBe(false);
  });

  it("a rule on a missing question counts as shown", () => {
    // evaluateFieldRule treats a rule with no question key as met; a missing answer compares as empty (hidden).
    expect(isOptionShown({ condition: { operator: "equals", value: "x" } }, {}, FIELDS)).toBe(true);
  });
});
