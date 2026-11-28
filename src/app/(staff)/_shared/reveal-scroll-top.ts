// The scrollTop that brings a row fully into a scrolling list with the least movement; unchanged when it is already in view.
export function revealScrollTop(scrollTop: number, viewHeight: number, rowTop: number, rowHeight: number): number {
  if (rowTop < scrollTop) return rowTop;
  if (rowTop + rowHeight > scrollTop + viewHeight) return rowTop + rowHeight - viewHeight;
  return scrollTop;
}
