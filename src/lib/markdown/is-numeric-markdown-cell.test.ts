import { describe, expect, it } from "vitest";
import { isNumericMarkdownCell } from "./is-numeric-markdown-cell";
import type { MdInline } from "./markdown-types";

const cell = (t: string): MdInline[] => [{ type: "text", text: t }];

describe("isNumericMarkdownCell", () => {
  it("accepts amounts, counts, percentages and negatives", () => {
    for (const t of ["S$1,200.00", "$860", "42", "-3.5%", "(1,200)", "SGD 1,200", "1,200.50 SGD", " 7 "]) expect(isNumericMarkdownCell(cell(t)), t).toBe(true);
  });

  it("refuses words, dates, long text, empty cells and formatted cells", () => {
    for (const t of ["Outstanding", "15 Dec", "12 clients waiting", "1,234,567,890,123,456.00", "", "-"]) expect(isNumericMarkdownCell(cell(t)), t).toBe(false);
    expect(isNumericMarkdownCell([])).toBe(false);
    expect(isNumericMarkdownCell([{ type: "strong", children: cell("42") }])).toBe(false);
    expect(isNumericMarkdownCell([...cell("1"), ...cell("2")])).toBe(false);
  });
});
