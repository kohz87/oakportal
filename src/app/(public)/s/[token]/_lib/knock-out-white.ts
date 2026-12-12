// Makes near-white pixels fully transparent, in place, so a photographed or scanned signature on white paper does not stamp a
// white box over the document.
export function knockOutWhite(rgba: Uint8ClampedArray): void {
  for (let i = 0; i < rgba.length; i += 4) {
    if (rgba[i]! >= 235 && rgba[i + 1]! >= 235 && rgba[i + 2]! >= 235) rgba[i + 3] = 0;
  }
}
