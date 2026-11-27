import Link from "next/link";
import { cx } from "@/components/ui/cx";
import type { GeneratedCounts } from "@/server/generation/count-generated-documents";
import { generatedListHref } from "../_lib/generated-list-href";
import type { GeneratedFilters } from "../_lib/read-generated-filters";

const STATUS_CHOICES: { value: GeneratedFilters["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "FINALIZED", label: "Finalized" },
  { value: "ARCHIVED", label: "Archived" },
];

// The status filter as the mockup's segmented control, each choice with its count.
export function GeneratedStatusChips({ filters, counts }: { filters: GeneratedFilters; counts: GeneratedCounts }) {
  return (
    <nav className="seg" aria-label="Filter by status">
      {STATUS_CHOICES.map((choice) => (
        <Link
          key={choice.value}
          href={generatedListHref({ ...filters, status: choice.value })}
          className={cx(filters.status === choice.value && "on")}
          aria-current={filters.status === choice.value ? "page" : undefined}
        >
          {choice.label} <span className="n">{counts[choice.value]}</span>
        </Link>
      ))}
    </nav>
  );
}
