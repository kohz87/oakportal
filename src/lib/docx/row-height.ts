import { HeightRule } from "docx";
import type { Element } from "domhandler";
import { readStyle } from "./read-style";

// The least height of a table row, from the cells that have one of their own; undefined lets the text decide.
export function rowHeight(cells: readonly Element[]) {
  const heights = cells.flatMap((cell) => {
    const { look } = readStyle(cell);
    return look?.kind === "cell" && look.look.height !== undefined ? [look.look.height] : [];
  });
  return heights.length > 0 ? { value: Math.round(Math.max(...heights) * 20), rule: HeightRule.ATLEAST } : undefined;
}
