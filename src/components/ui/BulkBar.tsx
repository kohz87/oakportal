import type { ReactNode } from "react";

export interface BulkBarProps {
  /** How many rows are ticked. */
  count: number;
  /** What the group of actions is for, for screen readers (for example "Actions for the selected companies"). */
  label: string;
  children: ReactNode;
}

// The bar of actions for ticked rows. It floats over the page at the bottom of the screen, so ticking a row never pushes the table down.
export function BulkBar({ count, label, children }: BulkBarProps) {
  return (
    <div className="acts bulk-bar" role="group" aria-label={label}>
      <b>{count + " selected"}</b>
      {children}
    </div>
  );
}
