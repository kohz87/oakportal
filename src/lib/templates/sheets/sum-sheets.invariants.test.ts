import fc from "fast-check";
import { describe, expect, it } from "vitest";
import type { SheetRoom } from "./sheet-types";
import { SHEET_GAP, sumSheets } from "./sum-sheets";

const [TOP, TEXT, HEIGHT] = [90, 930, 1122.5];
// The words of each page, how high they are, whether they start under the edge, and how high the room before them happens to be now.
const pages = fc.array(fc.record({ words: fc.integer({ min: 1, max: TEXT }), under: fc.constantFrom(0, 0, 12), room: fc.integer({ min: 0, max: 900 }) }), { minLength: 1, maxLength: 12 });

// Where every room stands, and where the words end, when the rooms are this high.
function layOut(all: readonly { words: number; under: number }[], heights: readonly number[]): { rooms: SheetRoom[]; end: number } {
  let at = TOP;
  const rooms: SheetRoom[] = [];
  all.forEach(({ words, under }, index) => {
    if (index > 0) {
      const height = heights[index - 1]!;
      at += height;
      rooms.push({ page: index, top: under, at, height });
    }
    at += words;
  });
  return { rooms, end: at };
}

describe("where the sheets of a document stand", () => {
  it("every page starts at the top of the text of its own sheet, however high the rooms were, and stays there when it is measured again", () => {
    fc.assert(
      fc.property(pages, (all) => {
        const first = layOut(all, all.slice(1).map(({ room }) => room));
        const { heights, sheets } = sumSheets({ ...first, top: TOP, textHeight: TEXT, height: HEIGHT });
        expect(sheets).toHaveLength(all.length);
        const now = layOut(all, heights);
        now.rooms.forEach(({ at, top }, index) => expect(at).toBeCloseTo(sheets[index + 1]!.top + TOP + top, 6));
        // Sheets as high as the paper, one gap apart, that hold all their words.
        sheets.forEach((sheet, index) => {
          expect(sheet.height).toBe(HEIGHT);
          if (index > 0) expect(sheet.top).toBeCloseTo(sheets[index - 1]!.top + HEIGHT + SHEET_GAP, 6);
        });
        expect(now.end).toBeLessThanOrEqual(sheets.at(-1)!.textEnd + 12 + 1e-6);
        const again = sumSheets({ ...now, top: TOP, textHeight: TEXT, height: HEIGHT });
        again.heights.forEach((height, index) => expect(height).toBeCloseTo(heights[index]!, 6));
      }),
    );
  });

  it("a page whose words grew past its end, before the pages follow, gets a longer sheet and never runs into the next", () => {
    fc.assert(
      fc.property(pages, fc.integer({ min: 0, max: 11 }), fc.integer({ min: 1, max: 600 }), (all, which, more) => {
        const grown = all.map((one, index) => (index === which % all.length ? { ...one, words: one.words + more } : one));
        const { heights, sheets } = sumSheets({ ...layOut(grown, all.slice(1).map(({ room }) => room)), top: TOP, textHeight: TEXT, height: HEIGHT });
        expect(Math.min(0, ...heights)).toBe(0);
        const { rooms, end } = layOut(grown, heights);
        const ends = [...rooms.map(({ at, height }) => at - height), end];
        sheets.forEach((sheet, index) => expect(ends[index]!).toBeLessThanOrEqual(sheet.top + sheet.height + 1e-6));
      }),
    );
  });
});
