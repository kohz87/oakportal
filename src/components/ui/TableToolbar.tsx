import type { ReactNode } from "react";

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
export function TableToolbar({ search, filters, more, columns }: TableToolbarProps) {
  return (
    <div className="tools tbar">
      <div className="tbar-l">
        {search}
        {filters}
      </div>
      <div className="tbar-r">
        {more}
        {columns}
      </div>
    </div>
  );
}
