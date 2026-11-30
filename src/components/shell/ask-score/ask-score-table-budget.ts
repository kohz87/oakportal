// What the 240px table budget of the 400px window leaves out of a 400px panel: the answer's avatar and padding, a scrollbar
// and three quote levels. The same reserve is taken off the maximised panel, so a table that fits there fits the same way.
const RESERVE_PX = 160;

// The normal window's width: a maximised panel no wider than this (a phone, where it only grows taller) gains nothing.
const NORMAL_PANEL_PX = 400;

// The table width budget for the maximised window, from its measured width. Undefined (normal window, not measured yet, or
// no wider than the normal window) leaves markdownTableFits on its default, so Maximise never makes a table worse.
export function askScoreTableBudget(maximised: boolean, panelWidth: number): number | undefined {
  if (!maximised || panelWidth <= NORMAL_PANEL_PX) return undefined;
  return Math.max(0, panelWidth - RESERVE_PX);
}
