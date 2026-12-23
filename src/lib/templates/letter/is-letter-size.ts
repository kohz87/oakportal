import { MAX_SIZE_PT, MIN_SIZE_PT } from "./document-fonts";

// Whether a number of points is a size text can have: within the limits, in halves.
export function isLetterSize(pt: number): boolean {
  return pt >= MIN_SIZE_PT && pt <= MAX_SIZE_PT && Number.isInteger(pt * 2);
}
