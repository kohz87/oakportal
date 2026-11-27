const stack: symbol[] = [];

// Tracks open overlays (dialogs, drawers) in the order they opened, so that Escape closes only the top one.
// Call it when an overlay opens, ask isTop() on Escape, and release() when it closes.
export function registerOverlay(): { isTop: () => boolean; release: () => void } {
  const token = Symbol("overlay");
  stack.push(token);
  return {
    isTop: () => stack[stack.length - 1] === token,
    release: () => {
      const index = stack.indexOf(token);
      if (index >= 0) stack.splice(index, 1);
    },
  };
}
