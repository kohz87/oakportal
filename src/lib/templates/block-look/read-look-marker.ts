import { BLOCK_LOOK_SCHEMAS } from "./block-look-schemas";
import { CELL_SIDES, type BlockLook } from "./block-look-types";
import { writeLookMarker } from "./write-look-marker";

// The look a marker (write-look-marker.ts) means, or null for anything that is not exactly one.
export function readLookMarker(marker: string): BlockLook | null {
  const [kind = "", ...rest] = marker.trim().split(" ");
  if (!Object.hasOwn(BLOCK_LOOK_SCHEMAS, kind)) return null;
  const parts = new Map(rest.map((part) => part.split("=", 2) as [string, string]));
  const number = (text: string | undefined) => (text === undefined ? undefined : Number(text));
  const line = (text: string | undefined) => {
    if (text === undefined || text === "none") return null;
    const [style, size, gap] = text.split("_");
    return { style, size: Number(size), ...(gap === undefined ? {} : { gap: Number(gap) }) };
  };
  const sides = <T>(of: (side: (typeof CELL_SIDES)[number], index: number) => T) => Object.fromEntries(CELL_SIDES.map((side, index) => [side, of(side, index)]));
  const height = parts.get("line")?.split("_");
  const raw =
    kind === "table"
      ? { left: number(parts.get("left")), width: number(parts.get("width")), seam: number(parts.get("seam")) }
      : kind === "cell"
        ? { lines: sides((side) => line(parts.get(side))), padding: sides((_side, index) => Number(parts.get("padding")?.split("_")[index])), align: parts.get("align"), width: number(parts.get("width")), height: number(parts.get("height")) }
        : {
            before: number(parts.get("before")), after: number(parts.get("after")), line: height && { kind: height[0], value: Number(height[1]) },
            left: number(parts.get("left")), right: number(parts.get("right")), first: number(parts.get("first")),
            over: line(parts.get("over")) ?? undefined, under: line(parts.get("under")) ?? undefined,
          };
  const { data } = BLOCK_LOOK_SCHEMAS[kind as BlockLook["kind"]].safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== undefined)));
  const look = data ? ({ kind, look: data } as BlockLook) : null;
  // Written again it must be the same: nothing unknown, twice or out of order gets by.
  return look && writeLookMarker(look) === marker.trim() ? look : null;
}
