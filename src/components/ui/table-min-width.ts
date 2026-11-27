import { ACTIONS_WIDTH, MIN_COLUMN_WIDTH, SELECT_WIDTH } from "./fixed-column-widths";

// The smallest width of a fixed-layout table: wide enough that the data column with the smallest share still gets its minimum
// (the shares are proportional, so every other column is then wider), plus the select and actions columns.
export function tableMinWidth(weights: readonly number[], hasSelect: boolean, hasActions: boolean): string {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const smallest = Math.min(...weights);
  const parts = [(total / smallest).toFixed(3) + " * " + MIN_COLUMN_WIDTH];
  if (hasSelect) parts.push(SELECT_WIDTH);
  if (hasActions) parts.push(ACTIONS_WIDTH);
  return "calc(" + parts.join(" + ") + ")";
}
