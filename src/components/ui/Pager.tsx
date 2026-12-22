import { Button } from "./Button";
import { ButtonLink } from "./ButtonLink";
import { pagerHref } from "./pager-href";

export interface PagerProps {
  /** The current page, from 1. */
  page: number;
  pageSize: number;
  total: number;
  /** The list link with its filters (for example "/companies?q=kopi"); the pager adds ?page=. */
  baseHref: string;
  /** What the rows are, singular and plural (for example "company", "companies"). */
  noun: [string, string];
  label?: string;
  /** true when the list was cut off before the end (more rows match than were loaded): the total reads "2000+". */
  more?: boolean;
  /** For a list paged on the page itself (no reload): Previous and Next are buttons that call this, and baseHref is not used. */
  onPage?: (page: number) => void;
  /** The address parameter that holds the page, when a page has two paged lists (for example "emailPage"). Default "page". */
  pageParam?: string;
}

// Previous and next links for a long list, on the same look as the Audit log pager. Hidden when one page holds everything.
export function Pager({ page, pageSize, total, baseHref, noun, label = "Pages", more = false, onPage, pageParam = "page" }: PagerProps) {
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  if (pageCount <= 1) return null;
  const current = Math.min(Math.max(1, page), pageCount);
  const first = (current - 1) * pageSize + 1;
  const last = Math.min(total, current * pageSize);
  return (
    <nav className="tools-l" aria-label={label}>
      <span className="sub">
        {first}-{last} of {total.toLocaleString("en-SG")}{more ? "+" : ""} {total === 1 ? noun[0] : noun[1]} · page {current} of {pageCount}
      </span>
      {onPage ? (
        // Both buttons stay, so the one just pressed keeps the keyboard focus on the first and last page.
        <>
          <Button size="sm" aria-disabled={current <= 1} onClick={() => (current > 1 ? onPage(current - 1) : undefined)}>
            Previous
          </Button>
          <Button size="sm" aria-disabled={current >= pageCount} onClick={() => (current < pageCount ? onPage(current + 1) : undefined)}>
            Next
          </Button>
        </>
      ) : (
        <>
          {current > 1 ? (
            <ButtonLink href={pagerHref(baseHref, current - 1, pageParam)} size="sm">
              Previous
            </ButtonLink>
          ) : null}
          {current < pageCount ? (
            <ButtonLink href={pagerHref(baseHref, current + 1, pageParam)} size="sm">
              Next
            </ButtonLink>
          ) : null}
        </>
      )}
    </nav>
  );
}
