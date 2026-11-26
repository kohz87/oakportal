import { ButtonLink } from "@/components/ui";
import type { AuditPageFilter } from "@/server/audit-log/schemas";
import { auditHref } from "../_lib/audit-href";

export interface AuditPagerProps {
  filter: AuditPageFilter;
  total: number;
  pageCount: number;
}

// Previous and next links. Each keeps the filters, so paging never loses them.
export function AuditPager({ filter, total, pageCount }: AuditPagerProps) {
  return (
    <nav className="acts" aria-label="Audit pages">
      <span className="sub">
        {total} {total === 1 ? "entry" : "entries"} · page {filter.page} of {pageCount}
      </span>
      {filter.page > 1 ? (
        <ButtonLink href={auditHref("/setup/audit", filter, { page: filter.page - 1 })} size="sm">
          Previous
        </ButtonLink>
      ) : null}
      {filter.page < pageCount ? (
        <ButtonLink href={auditHref("/setup/audit", filter, { page: filter.page + 1 })} size="sm">
          Next
        </ButtonLink>
      ) : null}
    </nav>
  );
}
