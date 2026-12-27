import type { DrawnSheet, SheetRoom } from "./sheet-types";

// Between two sheets.
export const SHEET_GAP = 24;
// Text that grew past the end of its page, until the breaks follow, may come this near the edge of the sheet; then the sheet gets longer.
const EDGE = 12;

export type SheetSums = { heights: number[]; sheets: DrawnSheet[] };

// How high each room must be for the page after it to start on a sheet of its own, and where the sheets stand, all in pixels from the top of the paper. rooms: in the order of their pages, as measured now; several of one page
// are the cells of one row. end: where the last words end now. flow: the sheets are as long as their text (a phone). What stands under a room moves with it, so one reading gives all heights; only after a row that is cut the next
// reading may still move something.
export function sumSheets({ rooms, end, top, textHeight, height, flow = false }: { rooms: readonly SheetRoom[]; end: number; top: number; textHeight: number; height: number; flow?: boolean }): SheetSums {
  const heights: number[] = [];
  const sheets: DrawnSheet[] = [];
  const bottom = height - top - textHeight;
  let start = 0;
  let moved = 0;
  // Ends a sheet under words that end here.
  const close = (words: number) => {
    const long = flow ? Math.max(words - start + bottom, top + bottom) : Math.max(height, words - start + EDGE);
    sheets.push({ top: start, height: long, textEnd: flow ? words : Math.max(start + top + textHeight, words) });
    start += long + SHEET_GAP;
  };
  for (let from = 0; from < rooms.length; ) {
    let to = from + 1;
    while (to < rooms.length && rooms[to]!.page === rooms[from]!.page) to++;
    const row = rooms.slice(from, to);
    const ends = row.map(({ at, height: now }) => at - now + moved);
    close(Math.max(...ends));
    // A page without words.
    while (sheets.length < row[0]!.page) close(start + top);
    const targets = row.map((one) => start + top + one.top);
    targets.forEach((target, i) => heights.push(Math.max(0, target - ends[i]!)));
    moved = targets.at(-1)! - row.at(-1)!.at;
    from = to;
  }
  close(end + moved);
  return { heights, sheets };
}
