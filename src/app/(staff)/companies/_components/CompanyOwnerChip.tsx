import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { CompanyListFilters } from "../_lib/company-types";
import { buildCompaniesHref } from "../_lib/build-companies-href";

export interface CompanyOwnerChipProps {
  filters: CompanyListFilters;
}

// Toggles the "owner = me" filter.
export function CompanyOwnerChip({ filters }: CompanyOwnerChipProps) {
  const on = filters.mine;
  return (
    <Link
      href={buildCompaniesHref({ ...filters, mine: !on })}
      className={cx("chip", on && "on")}
      aria-current={on ? "true" : undefined}
    >
      My companies
    </Link>
  );
}
