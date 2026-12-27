import { describe, expect, it } from "vitest";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import { cutTableGoesOn } from "./cut-table-goes-on";
import { joinCutTables } from "./join-cut-tables";
import { settleCutTables } from "./settle-cut-tables";

const thin = { style: "single", size: 0.5 };
const thick = { style: "single", size: 1.5 };
const NONE = { top: null, right: null, bottom: null, left: null };
// One piece of a table with a thick frame and thin lines between its rows.
const piece = (cut?: number): TiptapNode => ({
  type: "table", attrs: { look: { left: 0, ...(cut === undefined ? {} : { cut }) } },
  content: [{ type: "tableRow", content: [{ type: "tableCell", attrs: { look: { lines: { ...NONE, top: thin, bottom: thin }, edge: { top: thick, bottom: thick }, padding: { top: 0, right: 5, bottom: 0, left: 5 }, align: "top" } }, content: [{ type: "paragraph" }] }] }],
});
const linesOf = (tables: TiptapNode[]) => tables.map((one) => {
  const { lines, edge } = (one.content![0]!.content![0]!.attrs as { look: { lines: { top: typeof thin | null; bottom: typeof thin | null }; edge?: unknown } }).look;
  expect(edge).toBeUndefined();
  return [lines.top?.size ?? 0, lines.bottom?.size ?? 0, (one.attrs as { look: { seam?: number; cut?: number } }).look.seam ?? 0];
});

describe("a table cut in pieces at the rows that repeat", () => {
  it("has its top line on the first piece that prints and its bottom line on the last, whichever those are", () => {
    for (const count of [1, 2, 4]) {
      const pieces = Array.from({ length: count }, () => piece(1));
      settleCutTables(pieces);
      expect(linesOf(pieces)).toEqual(pieces.map((_one, index) => [index === 0 ? 1.5 : 0.5, index === count - 1 ? 1.5 : 0.5, index === 0 ? 0 : 0.5]));
      expect(pieces.every((one) => !("cut" in (one.attrs!.look as object)))).toBe(true);
    }
  });

  it("prints as more rows of the table above when its columns have no widths of their own, which each piece would else set by its words; one whose widths are known stays by itself", () => {
    const printed = (pieces: TiptapNode[], breaks: TiptapNode[] = []) => {
      const goesOn = cutTableGoesOn(pieces);
      settleCutTables(pieces, goesOn);
      return joinCutTables(pieces.map((node, at) => ({ node, html: node.type === "table" ? '<table class="t"><tbody><tr>' + at + "</tr></tbody></table>" : "<p></p>" })), goesOn, new Set(breaks));
    };
    const table = (rows: string) => '<table class="t"><tbody>' + rows + "</tbody></table>";
    const three = [piece(1), piece(1), piece(1)];
    expect(printed(three)).toBe(table("<tr>0</tr><tr>1</tr><tr>2</tr>"));
    // No line goes over another then.
    expect(linesOf(three)).toEqual([[1.5, 0.5, 0], [0.5, 0.5, 0], [0.5, 1.5, 0]]);
    const [first, onNewPage] = [piece(1), piece(1)];
    expect(printed([first, onNewPage], [onNewPage])).toBe(table("<tr>0</tr>") + "\n" + table("<tr>1</tr>"));
    expect(printed([piece(1), piece(2)])).toBe(table("<tr>0</tr>") + "\n" + table("<tr>1</tr>"));
    expect(printed([piece(1), { type: "paragraph" }, piece(1)])).toBe(table("<tr>0</tr>") + "\n<p></p>\n" + table("<tr>2</tr>"));
    const wide = [piece(1), piece(1)];
    for (const one of wide) (one.content![0]!.content![0]!.attrs!.look as { width?: number }).width = 100;
    expect(printed(wide)).toBe(table("<tr>0</tr>") + "\n" + table("<tr>1</tr>"));
    expect(linesOf(wide)[1]![2]).toBe(0.5);
  });

  it("is not joined with another table, or over text between them", () => {
    const [one, other] = [piece(1), piece(2)];
    settleCutTables([one, other]);
    expect(linesOf([one, other])).toEqual([[1.5, 1.5, 0], [1.5, 1.5, 0]]);
    const [above, under] = [piece(1), piece(1)];
    settleCutTables([above, { type: "paragraph" }, under]);
    expect(linesOf([above, under])).toEqual([[1.5, 1.5, 0], [1.5, 1.5, 0]]);
  });
});
