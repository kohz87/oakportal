import { z } from "zod";
import { roundPoints } from "./round-points";

// A length in points within limits, in the steps Word stores (a twentieth of a point).
export function pointsSchema(least: number, most: number) {
  return z.number().min(least).max(most).refine((value) => value === roundPoints(value));
}
