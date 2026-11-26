// Turns a distance in screen pixels into a fraction of the page size. Zero when the page has no size yet.
export function toFraction(pixels: number, sizePixels: number): number {
  return sizePixels > 0 ? pixels / sizePixels : 0;
}
