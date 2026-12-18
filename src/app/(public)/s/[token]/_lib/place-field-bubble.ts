import type { CSSProperties } from "react";
import type { PageSize, SignField } from "./signing-model";

type Box = Pick<SignField, "id" | "x" | "y" | "width" | "height">; // fractions 0..1 of the page

export type BubbleSide = "right" | "left" | "above" | "below" | "clear";

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
} // in page px

const GAP = 12; // clears the 5px ring of the current box
const FLAG_GAP = 16; // clears the flag drawn left of the current box
const DEFAULT_PAGE: PageSize = { width: 600, height: 848 };
const DEFAULT_WIDTH = 140;
const DEFAULT_HEIGHT = 76;
const PROBLEM_EXTRA_HEIGHT = 18;

// Places the guide beside the current box: right, left, above, below, else the first clear gap.
// Never over another of the signer's boxes. Follows Oakcloud's getSignatureProgressHintPlacement.
export function placeFieldBubble(input: {
  field: Box;
  others?: Box[]; // the signer's boxes on this page; may include `field` itself
  page?: PageSize; // the page on screen in px
  size?: PageSize; // the guide as measured in px
  problem?: boolean; // only used for the default height
}): { side: BubbleSide; style: CSSProperties } {
  const page = input.page ?? DEFAULT_PAGE;
  const measured = input.size ?? {
    width: DEFAULT_WIDTH,
    height: DEFAULT_HEIGHT + (input.problem ? PROBLEM_EXTRA_HEIGHT : 0),
  };
  const w = Math.min(measured.width, page.width);
  const h = measured.height;

  const toPx = (box: Box): Rect => ({
    left: box.x * page.width,
    right: (box.x + box.width) * page.width,
    top: box.y * page.height,
    bottom: (box.y + box.height) * page.height,
  });
  const me = toPx(input.field);
  const obstacles = (input.others ?? [])
    .filter((box) => box.id !== input.field.id)
    .map(toPx);

  const clamp = (value: number, low: number, high: number) => Math.min(Math.max(value, low), high);
  const rectAt = (left: number, top: number): Rect => ({ left, top, right: left + w, bottom: top + h });
  const inside = (r: Rect) => r.left >= 0 && r.top >= 0 && r.right <= page.width && r.bottom <= page.height;
  const overlaps = (a: Rect, b: Rect) =>
    a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; // touching edges do not count
  const covered = (r: Rect) => obstacles.filter((box) => overlaps(r, box));
  const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100000) / 1000}%`;
  // Anchored by its top edge, or by its bottom edge so a guide taller than estimated grows away from the box.
  const style = (r: Rect, anchorBottom: boolean): CSSProperties =>
    anchorBottom
      ? { left: pct(r.left, page.width), bottom: pct(page.height - r.bottom, page.height) }
      : { left: pct(r.left, page.width), top: pct(r.top, page.height) };

  const sideY = clamp(me.top + (me.bottom - me.top) / 2 - h / 2, 0, page.height - h);
  const alignedX = clamp(me.left, 0, page.width - w);
  const candidates: Array<[Exclude<BubbleSide, "clear">, Rect]> = [
    ["right", rectAt(me.right + GAP, sideY)],
    ["left", rectAt(me.left - FLAG_GAP - w, sideY)],
    ["above", rectAt(alignedX, me.top - GAP - h)],
    ["below", rectAt(alignedX, me.bottom + GAP)],
  ];
  for (const [side, r] of candidates) {
    if (inside(r) && covered(r).length === 0) {
      return { side, style: style(r, side === "above") };
    }
  }

  // Nothing beside or above or below fits: the first clear gap down the page, then back up.
  let y = me.bottom + GAP;
  while (y + h <= page.height) {
    const hits = covered(rectAt(alignedX, y));
    if (hits.length === 0) return { side: "clear", style: style(rectAt(alignedX, y), false) };
    y = Math.max(...hits.map((box) => box.bottom));
  }
  let edge = me.top - GAP;
  while (edge - h >= 0) {
    const hits = covered(rectAt(alignedX, edge - h));
    if (hits.length === 0) return { side: "clear", style: style(rectAt(alignedX, edge - h), true) };
    edge = Math.min(...hits.map((box) => box.top));
  }
  return { side: "clear", style: style(rectAt(alignedX, me.bottom + GAP), false) };
}
