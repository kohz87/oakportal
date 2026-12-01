/** The scrollLeft that brings a tab fully into view in a strip that scrolls sideways, moving as little as possible. Positions are viewport positions (getBoundingClientRect); a tab wider than the strip lines up with its left edge. */
export function priorityScrollLeft(scrollLeft: number, boxLeft: number, boxWidth: number, itemLeft: number, itemWidth: number): number {
  const start = itemLeft - boxLeft;
  if (start < 0 || itemWidth > boxWidth) return Math.max(0, Math.round(scrollLeft + start));
  const end = start + itemWidth;
  return end > boxWidth ? Math.round(scrollLeft + end - boxWidth) : scrollLeft;
}
