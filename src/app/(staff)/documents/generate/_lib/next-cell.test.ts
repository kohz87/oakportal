import { expect, it } from "vitest";
import { nextCell } from "./next-cell";

it("the arrow keys go through the overview by its rows and columns, and stop at its edges", () => {
  const table = { count: 6, columns: 3 };
  expect(["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp", "Home", "End", "Tab"].map((key) => nextCell(key, { at: 1, ...table }))).toEqual([2, 0, 4, 1, 0, 5, null]);
  expect(nextCell("ArrowDown", { at: 5, count: 6, columns: 1 })).toBe(5);
});
