import { describe, expect, it } from "vitest";
import { groupTextLines } from "./group-text-lines";

const item = (x: number, y: number, text: string, width = 30) => ({ x, y, width, text });

describe("groupTextLines", () => {
  it("joins words on one row into one line", () => {
    const lines = groupTextLines([item(72, 100, "Signed"), item(110, 101, "by"), item(150, 100, "ZZ")]);
    expect(lines).toEqual([{ x: 72, y: 100, text: "Signed by ZZ" }]);
  });

  it("splits a row at a wide gap into two columns", () => {
    const lines = groupTextLines([item(72, 500, "Left"), item(400, 500, "Right")]);
    expect(lines).toEqual([
      { x: 72, y: 500, text: "Left" },
      { x: 400, y: 500, text: "Right" },
    ]);
  });

  it("orders rows top to bottom", () => {
    const lines = groupTextLines([item(72, 300, "Lower"), item(72, 100, "Upper")]);
    expect(lines.map((line) => line.text)).toEqual(["Upper", "Lower"]);
  });

  it("drops blank items and collapses white space", () => {
    const lines = groupTextLines([item(72, 100, "   "), item(72, 200, "  Name   here ")]);
    expect(lines).toEqual([{ x: 72, y: 200, text: "Name here" }]);
  });

  it("joins without a space only letters or digits that touch", () => {
    const text = (first: string, x: number, second: string) => groupTextLines([item(72, 100, first), item(x, 100, second)])[0]!.text;
    expect(text("Dire", 102.5, "ctor")).toBe("Director");
    expect(text("Name", 90, "here")).toBe("Name here"); // overlapping, not touching
    expect(text("Signed:", 102.5, "Ana")).toBe("Signed: Ana");
    expect(text("Ana", 102.5, "(Director)")).toBe("Ana (Director)");
  });
});
