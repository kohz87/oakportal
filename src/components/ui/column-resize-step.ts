// One arrow key moves a column border by this many px; with Shift, by the larger step.
const STEP_PX = 16;
const BIG_STEP_PX = 64;

// The px change for a key pressed on a resize handle: left shrinks, right grows. Null for any other key.
export function columnResizeStep(event: { key: string; shiftKey: boolean }): number | null {
  const direction = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
  if (direction === 0) return null;
  return direction * (event.shiftKey ? BIG_STEP_PX : STEP_PX);
}
