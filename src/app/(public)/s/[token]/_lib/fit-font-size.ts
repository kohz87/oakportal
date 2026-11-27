// The largest font size, from startSize down to minSize, at which text measuring widthAt(size) fits in maxWidth.
// widthAt gives the text width in pixels at a font size. Text that fits at startSize keeps it; the result never drops below minSize.
export function fitFontSize(widthAt: (size: number) => number, maxWidth: number, startSize: number, minSize: number): number {
  const natural = widthAt(startSize);
  if (natural <= maxWidth || natural <= 0) return startSize;
  const scaled = Math.floor((startSize * maxWidth) / natural);
  return Math.max(minSize, Math.min(startSize, scaled));
}
