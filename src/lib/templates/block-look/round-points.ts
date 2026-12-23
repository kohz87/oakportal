// A length in points in the steps Word stores, a twentieth of a point.
export function roundPoints(value: number): number {
  return Math.round(value * 20) / 20 + 0;
}
