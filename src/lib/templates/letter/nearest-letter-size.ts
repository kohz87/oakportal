import { MAX_SIZE_PT, MIN_SIZE_PT } from "./document-fonts";

// The size nearest to a number of points that text can have.
export function nearestLetterSize(pt: number): number {
  return Math.min(MAX_SIZE_PT, Math.max(MIN_SIZE_PT, Math.round(pt * 2) / 2));
}
