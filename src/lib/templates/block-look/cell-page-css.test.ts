import { describe, expect, it } from "vitest";
import type { CellLook } from "./block-look-types";
import { cellPageCss } from "./cell-page-css";
import { lookCss } from "./look-css";

const line = { style: "single", size: 0.5 } as const;
const cell: CellLook = { lines: { top: line, right: line, bottom: line, left: line }, padding: { top: 0, right: 5.4, bottom: 0, left: 5.4 }, align: "top", height: 20 };
const css = (look: CellLook) => Object.fromEntries(lookCss({ kind: "cell", look }));

describe("cells that print to the point as in Word", () => {
  it("have rules of their own only on a page with such a cell", () => {
    const styles = (look: CellLook) => Object.entries(css(look)).map((one) => one.join(":")).join(";");
    expect(cellPageCss('<td style="' + styles(cell) + '">x</td>')).toBe("");
    expect(cellPageCss('<td style="' + styles({ ...cell, exact: true }) + '">x</td>')).toContain("--oak-over");
  });

  it("take back what a browser prints a thin line thicker, and leave an older cell as it was", () => {
    expect(css(cell)).not.toHaveProperty("--oak-over");
    expect(css(cell)).toMatchObject({ height: "20pt" });
    expect(css({ ...cell, exact: true })).toMatchObject({ "--oak-over": "0.25pt", height: "20.5pt", "overflow-wrap": "anywhere" });
  });
});
