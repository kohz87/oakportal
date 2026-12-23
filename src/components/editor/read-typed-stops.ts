import { MOST_STOPS, STOP_LIMITS } from "@/lib/templates/block-look/tab-stop-limits";
import { roundPoints } from "@/lib/templates/block-look/round-points";

// The tab stops somebody typed, in points ("144, 283.5"), from the left to the right and each once; an empty list for an empty box, null when anything in it is no place a stop can have, or there are too many.
export function readTypedStops(typed: string): number[] | null {
  const parts = typed.replace(/pt\b/gi, " ").split(/[\s,;]+/).filter((one) => one !== "");
  if (!parts.every((one) => /^\d{1,4}(?:\.\d+)?$/.test(one))) return null;
  const stops = [...new Set(parts.map((one) => roundPoints(Number(one))))].sort((a, b) => a - b);
  return stops.length <= MOST_STOPS && stops.every((one) => one >= STOP_LIMITS.least && one <= STOP_LIMITS.most) ? stops : null;
}
