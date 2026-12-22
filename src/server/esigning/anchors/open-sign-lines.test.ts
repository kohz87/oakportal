import { describe, expect, it } from "vitest";
import type { SignAnchor } from "@/lib/pdf/sign-anchor-schema";
import { anchorBox } from "./anchor-box";
import { openSignLines, type PlacedBox } from "./open-sign-lines";

const anchor = (block: string, field: SignAnchor["field"], y: number): SignAnchor => ({ key: "-|-|" + block + "|" + field, field, role: "Director", person: null, page: 1, x: 0.1, y, width: 0.3, height: 0.05 });
const LINES = [anchor("1", "signature", 0.1), anchor("1", "date", 0.2), anchor("2", "signature", 0.5), anchor("2", "date", 0.6)];
const box = (line: SignAnchor, more: Partial<PlacedBox> = {}): PlacedBox => ({ ...anchorBox(line), anchorKey: line.key, ...more });
const open = (...boxes: PlacedBox[]) => openSignLines(LINES, boxes).map(({ key, lines, untouched }) => [key, lines.map((line) => line.field), untouched]);

describe("the signature blocks nobody signs yet", () => {
  it("are all but those with a box on the line to sign", () => {
    expect(open()).toEqual([["-|-|1", ["signature", "date"], true], ["-|-|2", ["signature", "date"], true]]);
    expect(open(box(LINES[0]!))).toEqual([["-|-|2", ["signature", "date"], true]]);
  });
  it("include one with only a box for the date, which is not placed again", () => {
    expect(open(box(LINES[0]!), box(LINES[3]!))).toEqual([["-|-|2", ["signature"], false]]);
  });
  it("do not include one a person put a signature over by hand; a box of another kind, page or place does not count", () => {
    const hand = { anchorKey: null, yPercent: 0.12 };
    expect(open(box(LINES[0]!, hand), box(LINES[2]!))).toEqual([]);
    for (const wrong of [{ type: "TEXT" }, { pageNumber: 2 }, { yPercent: 0.3 }]) expect(open(box(LINES[0]!, { ...hand, ...wrong }), box(LINES[2]!))).toHaveLength(1);
  });
  it("without a line to sign go by their first line", () => {
    const dates = [anchor("1", "date", 0.2)];
    expect(openSignLines(dates, [])).toHaveLength(1);
    expect(openSignLines(dates, [box(dates[0]!)])).toEqual([]);
  });
});
