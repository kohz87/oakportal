import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { INTAKE_KINDS, type IntakeKind } from "@/server/intake/intake-kind";
import { intakeKindPlural } from "@/server/intake/intake-kind-plural";
import { intakeHref } from "../_lib/intake-href";

export interface IntakeSourceChipsProps {
  counts: Record<"ALL" | IntakeKind, number>;
  active: IntakeKind | null;
}

// Source filter. Each chip is a link, so the filter lives in the address bar.
export function IntakeSourceChips({ counts, active }: IntakeSourceChipsProps) {
  return (
    <div className="chips" role="group" aria-label="Filter by source">
      <Link href={intakeHref(null)} className={cx("chip", active === null && "on")} aria-current={active === null ? "true" : undefined}>
        All {counts.ALL}
      </Link>
      {INTAKE_KINDS.map((kind) => (
        <Link
          key={kind}
          href={intakeHref(kind)}
          className={cx("chip", active === kind && "on")}
          aria-current={active === kind ? "true" : undefined}
        >
          {intakeKindPlural(kind)} {counts[kind]}
        </Link>
      ))}
    </div>
  );
}
