// How many pixels are ink: a pixel counts when its alpha is 32 or more.
export function countInk(rgba: Uint8ClampedArray | Uint8Array): number {
  let count = 0;
  for (let i = 3; i < rgba.length; i += 4) {
    if (rgba[i]! >= 32) count++;
  }
  return count;
}
