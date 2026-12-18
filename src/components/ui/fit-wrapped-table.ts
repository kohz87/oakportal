import { columnsToHide, type FitColumn } from "./columns-to-hide";

export interface FitWrappedInput {
  /** The box's width; 0 until measured. */
  width: number;
  /** The drawn table's own width. */
  measured: number;
  columns: readonly FitColumn[];
  hideFirst?: readonly string[];
  /** Columns the person has just ticked: hidden after all the others. */
  justAdded?: readonly string[];
  showAll: boolean;
  /** 0: as designed. 1: tight (headings wrap, narrower padding). Each step above 1 hides one more column. */
  step: number;
}

export interface FitWrappedResult {
  hidden: string[];
  labels: string[];
  tight: boolean;
  /** The step to draw next: one more while the table is still wider than its box. */
  next: number;
  showAll: boolean;
  over: boolean;
}

/**
 * A table without set column widths wraps its cells, so no estimate says what fits: only its real width does. While it is wider
 * than its box it is first drawn tight, then loses one column at a time.
 */
export function fitWrappedTable({ width, measured, columns, hideFirst, justAdded, showAll, step }: FitWrappedInput): FitWrappedResult {
  // Every column that may go, in the order it goes.
  const order = columnsToHide(1, columns, 0, hideFirst, justAdded);
  const gone = order.slice(0, Math.max(0, step - 1));
  const over = width > 0 && measured > width;
  return {
    hidden: showAll ? [] : gone,
    labels: columns.filter((column) => gone.includes(column.key)).map((column) => column.label),
    tight: step > 0,
    next: over && !showAll && step <= order.length ? step + 1 : step,
    // Everything shown and it fits: the choice is spent.
    showAll: showAll && (width <= 0 || over),
    over,
  };
}
