// Where a layer goes under its button: below it, or above when there is no room below, and clamped to the view at the sides and top.
export function layerPosition(
  anchor: { top: number; bottom: number; left: number },
  size: { width: number; height: number },
  view: { width: number; height: number },
): { top: number; left: number } {
  const below = anchor.bottom + 4;
  let top = below;
  if (below + size.height > view.height - 8) {
    const above = anchor.top - 4 - size.height;
    top = above >= 8 ? above : Math.max(8, view.height - 8 - size.height);
  }
  const left = Math.max(8, Math.min(anchor.left, view.width - 8 - size.width));
  return { top, left };
}
