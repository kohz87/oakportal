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
  // Sizes hold dots of their own ("single_0.5"), so the two lines are parted at the dot before a word.
  const edge = parts.get("edge")?.split(/\.(?=[a-z])/);
  const form = parts.get("form")?.split("_");
  const [style, alike, lines] = parts.get("meets")?.split("_").map(Number) ?? [];
  const adds = parts.get("adds")?.split("_").map(Number);
  const between = line(parts.get("between"));
  const raw =
    kind === "table"
      ? { left: number(parts.get("left")), width: number(parts.get("width")), seam: number(parts.get("seam")), cut: number(parts.get("cut")) }
      : kind === "cell"
        ? { lines: sides((side) => line(parts.get(side))), padding: sides((_side, index) => Number(parts.get("padding")?.split("_")[index])), align: parts.get("align"), width: number(parts.get("width")), height: number(parts.get("height")), whole: parts.get("whole") === "1" ? true : undefined, exact: parts.get("exact") === "1" ? true : undefined, edge: edge && { top: line(edge[0]), bottom: line(edge[1]) } }
        : kind === "list"
          ? { after: number(parts.get("after")), left: number(parts.get("left")), hang: number(parts.get("hang")), mark: parts.get("mark"), form: form && { numbers: form[0], around: form[1] } }
          : kind === "tab"
            ? {}
            : {
            before: number(parts.get("before")), after: number(parts.get("after")), line: height && { kind: height[0], value: Number(height[1]) },
            left: number(parts.get("left")), right: number(parts.get("right")), first: number(parts.get("first")),
            over: line(parts.get("over")) ?? undefined, under: line(parts.get("under")) ?? undefined,
            tabs: parts.get("tabs")?.split("_").map(Number), room: parts.get("room") === "1" ? true : undefined, pages: parts.get("pages")?.split("_"),
            meets: style === undefined ? undefined : { style, ...(alike === 1 ? { alike: true } : {}), lines, ...(between ? { between } : {}), ...(adds ? { adds: { before: adds[0], after: adds[1] } } : {}) },
          };
  const { data } = BLOCK_LOOK_SCHEMAS[kind as BlockLook["kind"]].safeParse(Object.fromEntries(Object.entries(raw).filter(([, value]) => value !== undefined)));
  const look = data ? ({ kind, look: data } as BlockLook) : null;
  // Written again it must be the same: nothing unknown, twice or out of order gets by.
  return look && writeLookMarker(look) === marker.trim() ? look : null;
}
