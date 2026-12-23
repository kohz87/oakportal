import { LINE_SIZES, type DrawnLine } from "@/lib/templates/block-look/block-look-types";
import { addNote } from "./add-note";
import type { Converter } from "./convert-types";
import type { WordEdge } from "./read-word-edge";

const KINDS: Readonly<Record<string, DrawnLine["style"]>> = { single: "single", thick: "single", double: "double", dotted: "dotted", dashed: "dashed", dashSmallGap: "dashed" };
const BLACK = ["auto", "000000", "black"];

// A line of a Word file as one of ours, null for none. A kind, width or colour we have not becomes the nearest and is reported.
export function drawnLine(cx: Converter, edge: WordEdge | null): DrawnLine | null {
  if (!edge) return null;
  const pt = edge.size / 8;
  const size = LINE_SIZES.reduce((best, one) => (Math.abs(one - pt) < Math.abs(best - pt) ? one : best));
  const style = KINDS[edge.kind] ?? "single";
  if (!Object.hasOwn(KINDS, edge.kind)) addNote(cx, "changed", "line-look", "A line drawn as “" + edge.kind + "” in Word prints as a plain line.");
  if (Math.abs(size - pt) > 0.126) addNote(cx, "changed", "line-look", "A line of " + pt + " pt prints " + size + " pt thick.");
  if (!BLACK.includes(edge.colour)) addNote(cx, "changed", "line-look", "A coloured line prints in black.");
  return { style, size };
}
