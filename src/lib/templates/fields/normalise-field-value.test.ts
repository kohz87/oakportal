import { describe, expect, it } from "vitest";
import type { FieldSpec } from "./field-spec";
import { normaliseFieldValue } from "./normalise-field-value";

function spec(type: FieldSpec["type"]): FieldSpec {
  return { key: "custom.x", label: "X", type, choices: [], source: "set" };
}

describe("normaliseFieldValue", () => {
  it("turns an old saved value into the control's value", () => {
    expect(normaliseFieldValue(spec("date"), "15 Mar 2027")).toBe("2027-03-15");
    expect(normaliseFieldValue(spec("currency"), "S$1,000")).toBe("1000");
    expect(normaliseFieldValue(spec("boolean"), "Yes")).toBe("yes");
    expect(normaliseFieldValue(spec("time"), "14:30")).toBe("2:30 pm");
  });

  it("keeps an unreadable value unchanged", () => {
    expect(normaliseFieldValue(spec("date"), "soon")).toBe("soon");
    expect(normaliseFieldValue(spec("currency"), "soon")).toBe("soon");
  });
});
