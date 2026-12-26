import type { OpenPoints } from "./open-points";

// The number a document shows where only one fits: its orange fields, or what else is open when it has none. 0 is complete.
export function countOpenPoints({ blanks, deadRefs, needs }: OpenPoints): number {
  return blanks || deadRefs + needs.length;
}
