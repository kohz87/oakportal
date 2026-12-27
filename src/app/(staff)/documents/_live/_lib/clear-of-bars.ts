const GAP = 12;
const height = (name: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name)) || 0;

// How near the edges of the window the cursor may come while somebody types: never under the bar on top of the screen, nor under the bar at its foot, however high they are then.
export const clearOfBars = {
  left: 0,
  right: 0,
  get top() {
    return height("--top-h") + GAP;
  },
  get bottom() {
    return height("--foot-h") + GAP;
  },
};
