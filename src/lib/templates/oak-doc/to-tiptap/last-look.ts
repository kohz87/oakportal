import type { FONT_LOOK, INK_LOOK, SIZE_LOOK } from "./letter-look";

// The font or size among a run's marks, or null. The last one counts: a character style's stands after its paragraph's.
export function lastLook(marks: ReadonlySet<string>, kind: typeof FONT_LOOK | typeof SIZE_LOOK | typeof INK_LOOK): string | null {
  return [...marks].findLast((mark) => mark.startsWith(kind))?.slice(kind.length) ?? null;
}
