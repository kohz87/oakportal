import { roundPoints } from "@/lib/templates/block-look/round-points";

// The tab stops somebody typed, in points ("144, 283.5"), from the left to the right and each once; an empty list for an empty box, null when anything in it is no place on the page.
export function readTypedStops(typed: string): number[] | null {
  const parts = typed.replace(/pt\b/gi, " ").split(/[\s,;]+/).filter((one) => one !== "");
  if (!parts.every((one) => /^\d{1,4}(?:\.\d+)?$/.test(one))) return null;
  return [...new Set(parts.map((one) => roundPoints(Number(one))))].sort((a, b) => a - b);
}
