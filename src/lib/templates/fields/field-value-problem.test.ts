import { describe, expect, it } from "vitest";
import type { FieldSpec } from "./field-spec";
import { fieldValueProblem } from "./field-value-problem";

function spec(type: FieldSpec["type"], source: FieldSpec["source"] = "set", choices: FieldSpec["choices"] = []): FieldSpec {
  return { key: "custom.x", label: "X", type, choices, source };
}

describe("fieldValueProblem", () => {
  it("names what is wrong with each type", () => {
    expect(fieldValueProblem(spec("date"), "soon")).toBe("Enter a date like 1 Dec 2026.");
    expect(fieldValueProblem(spec("time"), "later")).toBe("Enter a time like 14:30 or 2:30pm.");
    expect(fieldValueProblem(spec("number"), "many")).toBe("Enter a number.");
    expect(fieldValueProblem(spec("currency"), "many")).toBe("Enter a number.");
    expect(fieldValueProblem(spec("choice", "set", [{ value: "A", label: "A" }]), "B")).toBe("Choose one of the options.");
  });

  it("accepts readable values", () => {
    expect(fieldValueProblem(spec("date"), "1 Dec 2026")).toBeNull();
    expect(fieldValueProblem(spec("time"), "14:30")).toBeNull();
    expect(fieldValueProblem(spec("number"), "1,000")).toBeNull();
    expect(fieldValueProblem(spec("currency"), "S$1,000.50")).toBeNull();
    expect(fieldValueProblem(spec("choice", "set", [{ value: "A", label: "A" }]), "A")).toBeNull();
  });

  it("takes the words for the date an agreement takes effect, and for no other date", () => {
    expect(fieldValueProblem({ ...spec("date"), key: "agreement.effectiveDate" }, " The date of signing ")).toBeNull();
    expect(fieldValueProblem({ ...spec("date"), key: "agreement.effectiveDate" }, "soon")).toBe("Enter a date like 1 Dec 2026.");
    expect(fieldValueProblem(spec("date"), "the date of signing")).toBe("Enter a date like 1 Dec 2026.");
  });

  it("passes a blank value", () => {
    expect(fieldValueProblem(spec("date"), "  ")).toBeNull();
  });

  it("never blocks an inferred type", () => {
    expect(fieldValueProblem(spec("currency", "inferred"), "waived")).toBeNull();
  });
});
