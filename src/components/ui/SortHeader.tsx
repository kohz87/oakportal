import Link from "next/link";
import type { ReactNode } from "react";
import type { SortState } from "@/lib/sort/sort-types";
import { sortHref } from "./sort-href";

export interface SortHeaderProps {
  label: ReactNode;
  columnKey: string;
  /** The list's link with its filters; the header adds ?sort= and ?dir=. */
  baseHref: string;
  current?: SortState;
}

// A column header that sorts: a link that opens the list in this column's order. The arrow shows the active column and direction.
export function SortHeader({ label, columnKey, baseHref, current }: SortHeaderProps) {
  const active = current?.key === columnKey ? current.dir : undefined;
  const next = !active ? "ascending" : active === "asc" ? "descending" : "back to the default order";
  return (
    <Link href={sortHref(baseHref, columnKey, current)} className="th-sort" data-dir={active} scroll={false} title={"Sort by this column: " + next}>
      {label}
    </Link>
  );
}
