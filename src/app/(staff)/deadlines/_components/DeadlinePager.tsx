import Link from "next/link";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

export interface DeadlinePagerProps {
  search: DeadlineSearch;
  page: number;
  totalPages: number;
}

// Previous and next links for the table. Hidden when everything fits on one page.
export function DeadlinePager({ search, page, totalPages }: DeadlinePagerProps) {
  if (totalPages <= 1) return null;
  return (
    <nav className="tools" aria-label="Pages">
      {page > 1 ? (
        <Link className="btn sm" href={deadlineHref(search, { page: page - 1 })} scroll={false}>Previous</Link>
      ) : null}
      <span className="mut">Page {page} of {totalPages}</span>
      {page < totalPages ? (
        <Link className="btn sm" href={deadlineHref(search, { page: page + 1 })} scroll={false}>Next</Link>
      ) : null}
    </nav>
  );
}
