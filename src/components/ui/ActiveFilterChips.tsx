import Link from "next/link";
import { isCompanyScopeHref } from "./is-company-scope-href";

export interface ActiveFilterItem {
  key: string;
  label: string;
  // The same page with this filter removed.
  href: string;
  // A plain link (full page load) for a chip that goes through a route, such as one that clears the company cookie.
  plain?: boolean;
}

export interface ActiveFilterChipsProps {
  items: ActiveFilterItem[];
  /** The same page with every filter removed; with it, a Clear filters link follows the chips (a plain link when it goes through the route that clears the company). */
  clearHref?: string;
}

// The "Filtered by" line: one removable chip per active filter (each a link that drops that filter from the address), then
// Clear filters. Nothing shows when no filter is on.
export function ActiveFilterChips({ items, clearHref }: ActiveFilterChipsProps) {
  if (items.length === 0) return null;
  return (
    <div className="filtered-by">
      <span className="filtered-by-label">Filtered by</span>
      <div className="chips" role="group" aria-label="Active filters">
        {items.map((item) => {
          const content = (
            <>
              <span className="chip-label" title={item.label}>
                {item.label}
              </span>
              <span aria-hidden="true">×</span>
              <span className="sr-only">Remove filter: {item.label}</span>
            </>
          );
          return item.plain ? (
            <a key={item.key} href={item.href} className="chip on filter-chip">
              {content}
            </a>
          ) : (
            <Link key={item.key} href={item.href} scroll={false} className="chip on filter-chip">
              {content}
            </Link>
          );
        })}
      </div>
      {clearHref && isCompanyScopeHref(clearHref) ? (
        <a href={clearHref} className="btn sm ghost">
          Clear filters
        </a>
      ) : null}
      {clearHref && !isCompanyScopeHref(clearHref) ? (
        <Link href={clearHref} scroll={false} className="btn sm ghost">
          Clear filters
        </Link>
      ) : null}
    </div>
  );
}
