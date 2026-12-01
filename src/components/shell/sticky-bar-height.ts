// The height a sticky bar takes from the top of the screen: its own height while it is sticky, nothing when it scrolls away.
export function stickyBarHeight(position: string, height: number): number {
  return position === "sticky" ? Math.round(height) : 0;
}
