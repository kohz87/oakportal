import type { Element } from "domhandler";
import { readStyle } from "./read-style";

// Whether a table row stays whole on one page, as one of its cells says.
export function isWholeRow(cells: readonly Element[]): boolean {
  return cells.some((cell) => {
    const { look } = readStyle(cell);
    return look?.kind === "cell" && look.look.whole === true;
  });
}
