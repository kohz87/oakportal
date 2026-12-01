import { Fragment, type ReactNode } from "react";

export interface TableToolbarProps {
  /** The search box. */
  search?: ReactNode;
  /** Chips or other filters that sit beside the search box. */
  filters?: ReactNode;
  /** The "..." menu (and any button that goes with it). */
  more?: ReactNode;
  /** The Columns button. */
  columns?: ReactNode;
}

// The one toolbar above every list table, as in the mockup: search, then filters on the left; the "..." menu, then
// Columns, on the right. It stays on one row down to a phone; on a phone the search takes its own full-width row above the buttons.
// Each piece sits in a keyed fragment: pieces made by a server page arrive as elements React has not checked, and two of them side by side
// in one parent made React log a missing-key warning on every list page.
export function TableToolbar({ search, filters, more, columns }: TableToolbarProps) {
  return (
    <div className="tools tbar">
      <div className="tbar-l">
        <Fragment key="search">{search}</Fragment>
        <Fragment key="filters">{filters}</Fragment>
      </div>
      <div className="tbar-r">
        <Fragment key="more">{more}</Fragment>
        <Fragment key="columns">{columns}</Fragment>
      </div>
    </div>
  );
}
