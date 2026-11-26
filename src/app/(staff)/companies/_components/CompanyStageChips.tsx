import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { COMPANY_STAGES } from "@/server/companies/schemas";
import type { CompanyStage, CompanyListFilters } from "../_lib/company-types";
import { buildCompaniesHref } from "../_lib/build-companies-href";
import { stageLabel } from "@/lib/labels/stage-label";

export interface CompanyStageChipsProps {
  filters: CompanyListFilters;
  counts: Record<CompanyStage, number>;
  total: number;
}

// One chip per stage with its count, plus "All". Each chip is a link that keeps the other filters.
export function CompanyStageChips({ filters, counts, total }: CompanyStageChipsProps) {
  const items: { label: string; stage: CompanyStage | undefined; count: number }[] = [
    { label: "All", stage: undefined, count: total },
    ...COMPANY_STAGES.map((stage) => ({ label: stageLabel(stage), stage, count: counts[stage] })),
  ];
  return (
    <div className="chips" role="group" aria-label="Stage">
      {items.map((item) => {
        const on = filters.stage === item.stage;
        return (
          <Link
            key={item.label}
            href={buildCompaniesHref({ ...filters, stage: item.stage })}
            className={cx("chip", on && "on")}
            aria-current={on ? "true" : undefined}
          >
            {item.label} {item.count}
          </Link>
        );
      })}
    </div>
  );
}
