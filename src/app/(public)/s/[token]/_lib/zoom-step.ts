// The zoom levels the viewer steps through. Fit width is 1.
const STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3];

// The next zoom level in one direction from the current one. Stops at the ends.
export function zoomStep(current: number, direction: "in" | "out"): number {
  if (direction === "in") return STEPS.find((step) => step > current) ?? STEPS[STEPS.length - 1]!;
  return [...STEPS].reverse().find((step) => step < current) ?? STEPS[0]!;
}
