import Link from "next/link";
import type { ReactNode } from "react";

// A link inside a table cell that shows the full text on hover. The row's own link covers the row, so this one sits above it; it goes
// to the same place, and it is out of the tab order because the row link already is in it.
export function CellLink({
  href,
  title,
  children,
}: {
  href: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className="esg-cell-link" tabIndex={-1} title={title}>
      {children}
    </Link>
  );
}
