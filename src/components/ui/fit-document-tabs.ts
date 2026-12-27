export interface DocumentTabsFit {
  /** One low line each, with a mark before the name cut short, instead of the whole name over how it stands. */
  compact: boolean;
  /** The documents that are tabs, by index, in their own order. */
  shown: number[];
  /** Those behind "+N", in their own order. */
  rest: number[];
}

const LEAST_WIDTH = 150;
const GAP = 4;
const PHONE = 500;
// Room kept for "+N", and for the chosen low tab and each other one.
const MORE = 86;
const ROOM = { chosen: 230, other: 94 };
const ROOM_ON_PHONE = { chosen: 170, other: 72 };

// Which documents are tabs in a strip this many px wide. All have their whole names while each has room for one. The chosen one always is a tab; it takes the last place when its own is behind "+N". Before the strip is measured (0) all are.
export function fitDocumentTabs({ count, current, width }: { count: number; current: number; width: number }): DocumentTabsFit {
  const all = Array.from({ length: count }, (_, index) => index);
  const compact = width > 0 && count > 1 && (width - GAP * (count - 1)) / count < LEAST_WIDTH;
  if (!compact || width <= 0) return { compact, shown: all, rest: [] };
  const { chosen, other } = width < PHONE ? ROOM_ON_PHONE : ROOM;
  const fits = (room: number) => 1 + Math.max(0, Math.floor((room - chosen) / (other + GAP)));
  if (count <= fits(width)) return { compact, shown: all, rest: [] };
  const places = Math.min(count - 1, fits(width - MORE - GAP));
  const shown = current < places ? all.slice(0, places) : [...all.slice(0, places - 1), current];
  return { compact, shown, rest: all.filter((index) => !shown.includes(index)) };
}
