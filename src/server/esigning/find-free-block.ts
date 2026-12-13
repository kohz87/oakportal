import type { PlacedRect, SignerBlock } from "./auto-place-layout";

const GAP = 0.004;
const STEP = 0.002;

// Where a new signature block goes on a page without covering a box that is already there: the usual rows first, then
// further down, then upwards from the block, then ever smaller. Placed boxes are never moved. Fractions of the page.
export function findFreeBlock(taken: readonly PlacedRect[], rows: readonly SignerBlock[], needsDate: boolean): SignerBlock {
  const first = rows[0]!;
  const usual = rows.map((row) => row.signature.yPercent);
  for (let height = first.signature.heightPercent; height > 0.005; height /= 2) {
    const at = (y: number): SignerBlock => ({
      signature: { ...first.signature, yPercent: y, heightPercent: height },
      date: { ...first.date, yPercent: y, heightPercent: height },
    });
    const free = (y: number) => {
      if (y < 0 || y + height > 1) return false;
      const block = at(y);
      return (needsDate ? [block.signature, block.date] : [block.signature]).every((rect) =>
        taken.every(
          (box) =>
            rect.xPercent >= box.xPercent + box.widthPercent ||
            box.xPercent >= rect.xPercent + rect.widthPercent ||
            rect.yPercent >= box.yPercent + box.heightPercent + GAP / 2 ||
            box.yPercent >= rect.yPercent + rect.heightPercent + GAP / 2,
        ),
      );
    };
    const top = first.signature.yPercent;
    const down = Array.from({ length: Math.ceil((1 - top) / STEP) }, (_, index) => top + index * STEP);
    const up = Array.from({ length: Math.ceil(top / STEP) }, (_, index) => top - (index + 1) * STEP);
    const found = [...usual, ...down, ...up].find(free);
    if (found !== undefined) return at(Math.round(found * 10000) / 10000);
  }
  // A page with no room at all: the first row, for the person to move.
  return first;
}
