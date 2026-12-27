// Chrome puts a running band this far from the edge of the paper; the gap is left between it and the text.
const EDGE_MM = 4;
const GAP_MM = 2;
const MM_PER_PX = 25.4 / 96;

// How much of the page a letterhead band of this height (in pixels) needs, in millimetres from the edge.
export function bandRoomMm(heightPx: number): number {
  return Math.round((EDGE_MM + heightPx * MM_PER_PX + GAP_MM) * 100) / 100;
}
