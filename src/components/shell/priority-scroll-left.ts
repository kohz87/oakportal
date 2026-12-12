/** The scrollLeft that brings a tab fully into view in a strip that scrolls sideways, moving as little as possible. Positions are viewport positions (getBoundingClientRect). `inset` keeps the tab clear of the scroll arrows that cover the strip's ends; a tab wider than the strip lines up `inset` from its left edge. */
export function priorityScrollLeft(scrollLeft: number, boxLeft: number, boxWidth: number, itemLeft: number, itemWidth: number, inset: number): number {
  const start = itemLeft - boxLeft;
  const end = start + itemWidth;
  if (itemWidth > boxWidth - 2 * inset) return Math.max(0, Math.round(scrollLeft + start - inset));
  if (start < inset) return Math.max(0, Math.round(scrollLeft + start - inset));
  if (end > boxWidth - inset) return Math.round(scrollLeft + end - boxWidth + inset);
  return scrollLeft;
}
