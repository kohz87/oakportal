// Widths of a fixed-layout table (class cols-fixed), kept apart from the weighted data columns.
export const SELECT_COLUMN_KEY = "select";
export const SELECT_WIDTH = "2.5rem";
// Fixed width kept for the actions column (Edit and the like): enough for one small button at every screen width.
export const ACTIONS_WIDTH = "6.5rem";
// No data column is drawn narrower than this: with many columns shown the table grows wider than its card instead.
export const MIN_COLUMN_WIDTH = "4rem";
// The data columns' percentages add up to a little under 100% so the fixed columns fit in what is left.
export const DATA_SHARE = 95;
