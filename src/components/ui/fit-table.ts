import { columnsToHide, type FitColumn } from "./columns-to-hide";

// The estimate may be this much wider than the box before the table is forced to its estimated width: a few px are only the
// estimate being generous, and a real overflow shows in the measured width.
const SLACK_PX = 40;

export interface FitTableInput {
  /** The box's width; 0 until measured. */
  width: number;
  columns: readonly FitColumn[];
  extraPx: number;
  hideFirst?: readonly string[];
  /** Columns the person has just ticked: hidden after all the others. */
  justAdded?: readonly string[];
  /** "Show all columns" was pressed. */
  showAll: boolean;
  /** The drawn table's own width; 0 until measured. */
  measured: number;
}

export interface FitTableResult {
  /** The columns not drawn. */
  hidden: string[];
  /** The labels of the columns that do not fit (also while all are shown). */
  labels: string[];
  /** Still true only while something does not fit, so the choice does not come back unasked after the window widens. */
  showAll: boolean;
  /** The width the drawn columns need. */
  need: number;
  /** The table must be given that width. */
  stretch: boolean;
  /** The box scrolls sideways. */
  over: boolean;
}

/** What a table box draws at its width: which columns hide, and whether it scrolls sideways. */
export function fitTable({ width, columns, extraPx, hideFirst, justAdded, showAll, measured }: FitTableInput): FitTableResult {
  const fitted = columnsToHide(width, columns, extraPx, hideFirst, justAdded);
  const all = showAll && (width <= 0 || fitted.length > 0);
  const hidden = all ? [] : fitted;
  const need = extraPx + columns.reduce((sum, column) => (hidden.includes(column.key) ? sum : sum + column.px), 0);
  const stretch = width > 0 && need > width + (all ? 0 : SLACK_PX);
  return {
    hidden,
    labels: columns.filter((column) => fitted.includes(column.key)).map((column) => column.label),
    showAll: all,
    need,
    stretch,
    over: width > 0 && (stretch || measured > width),
  };
}
