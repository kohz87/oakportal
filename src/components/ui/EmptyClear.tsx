import Link from "next/link";
import type { EmptyDescription } from "./describe-empty";
import { isCompanyScopeHref } from "./is-company-scope-href";

export interface EmptyClearProps {
  empty: EmptyDescription;
  /** The same list with no search and no filters. */
  href: string;
}

// The Clear button under an empty list that a search or filter emptied. Nothing shows for a list that is simply empty.
export function EmptyClear({ empty, href }: EmptyClearProps) {
  if (!empty.filtered) return null;
  // A link through the route that clears the top-bar company must be a plain link: a Next link would prefetch it and clear the company on sight.
  if (isCompanyScopeHref(href)) {
    return (
      <a href={href} className="btn sm empty-clear">
        {empty.clearLabel}
      </a>
    );
  }
  return (
    <Link href={href} className="btn sm empty-clear" scroll={false}>
      {empty.clearLabel}
    </Link>
  );
}
