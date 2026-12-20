import { describe, expect, it } from "vitest";
import type { FieldChoice } from "@/lib/forms/options/field-choice";
import { readFieldOptions } from "@/lib/forms/options/read-field-option";
import { assertRowsCurrent } from "./assert-rows-current";

const entries: FieldChoice[] = readFieldOptions([{ value: "red", label: "Red" }, { value: "green", label: "Green" }]);
const row = (origin: number | null, originValue?: string | null) => ({
  origin, originValue, label: "x", defaultSelected: false, requiredSelected: false, allowTextInput: false, textInputLabel: null,
  tooltipText: null, bodyHtml: null, childSelectionMode: "multiple" as const,
});

describe("assertRowsCurrent", () => {
  it("passes rows that still find their stored value", () => {
    expect(() => assertRowsCurrent([row(0, "red"), row(1, "green"), row(null, null)], entries)).not.toThrow();
  });

  it("refuses a row whose index now holds another value", () => {
    expect(() => assertRowsCurrent([row(0, "green")], entries)).toThrow("These choices changed. Reload the page.");
    expect(() => assertRowsCurrent([row(5, "red")], entries)).toThrow("These choices changed. Reload the page.");
  });

  it("accepts a row from an older panel that names no value", () => {
    expect(() => assertRowsCurrent([row(0)], entries)).not.toThrow();
  });
});
