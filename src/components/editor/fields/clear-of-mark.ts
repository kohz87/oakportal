type Box = { left: number; right: number; top: number; bottom: number };

const GAP = 12;
const EDGE = 8;

// How far a menu moves sideways so that it does not lie over the place it is opened for: the shorter way to the right or the left of it, 0 when it lies clear already or there is room on neither side. What the menu covers further down, once a group
// in it opens, counts too, so that it moves once and not while it is used.
export function clearOfMark(menu: Pick<Box, "left" | "right" | "top">, mark: Box, width: number): number {
  if (mark.bottom <= menu.top || mark.right + GAP <= menu.left || mark.left - GAP >= menu.right) return 0;
  const ways = [mark.right + GAP - menu.left, mark.left - GAP - menu.right].filter((by) => menu.left + by >= EDGE && menu.right + by <= width - EDGE);
  return ways.sort((a, b) => Math.abs(a) - Math.abs(b))[0] ?? 0;
}
