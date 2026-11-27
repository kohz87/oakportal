"use client";

import type { ReactNode } from "react";
import { ColumnsChooser } from "@/components/ui";
import type { ColumnOption } from "@/components/ui/resolve-visible-columns";

export interface TableToolsProps {
  /** The search box or chips at the left of the toolbar. */
  left?: ReactNode;
  tableId: string;
  columns: ColumnOption[];
  value: string[];
  onChange: (next: string[]) => void;
}

// The mockup's table toolbar (.tools): search or chips on the left, the Columns chooser at the right.
export function TableTools({ left, tableId, columns, value, onChange }: TableToolsProps) {
  return (
    <div className="tools">
      <div className="tools-l fill">{left}</div>
      <ColumnsChooser tableId={tableId} columns={columns} value={value} onChange={onChange} />
    </div>
  );
}
