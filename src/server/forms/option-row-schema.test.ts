import { describe, expect, it } from "vitest";
import { optionRowsSchema } from "./option-row-schema";

function row(over: Record<string, unknown> = {}) {
  return {
    origin: null,
    label: "Made up",
    defaultSelected: false,
    requiredSelected: false,
    allowTextInput: false,
    textInputLabel: null,
    tooltipText: null,
    bodyHtml: null,
    childSelectionMode: "multiple",
    children: [],
    ...over,
  };
}

describe("optionRowsSchema", () => {
  it("a valid row passes", () => {
    expect(optionRowsSchema.safeParse([row()]).success).toBe(true);
  });

  it("a blank label is refused", () => {
    expect(optionRowsSchema.safeParse([row({ label: "   " })]).success).toBe(false);
  });

  it("children cannot have children", () => {
    const nested = row({ children: [{ ...row(), children: [row()] }] });
    expect(optionRowsSchema.safeParse([nested]).success).toBe(false);
  });

  it("a child sent with an empty children list passes (the editor sends one on every row)", () => {
    expect(optionRowsSchema.safeParse([row({ children: [{ ...row(), origin: 0, children: [] }] })]).success).toBe(true);
  });

  it("more than 500 rows are refused", () => {
    const rows = Array.from({ length: 501 }, () => row());
    expect(optionRowsSchema.safeParse(rows).success).toBe(false);
  });

  it("a tooltip of 900 characters is kept, and one over 2,000 is refused", () => {
    expect(optionRowsSchema.safeParse([row({ tooltipText: "x".repeat(900) })]).success).toBe(true);
    expect(optionRowsSchema.safeParse([row({ tooltipText: "x".repeat(2001) })]).success).toBe(false);
  });
});
