import Link from "next/link";
import { cx } from "@/components/ui/cx";
import { generatedListHref } from "../_lib/generated-list-href";
import type { GeneratedFilters } from "../_lib/read-generated-filters";

const STATUS_CHOICES: { value: GeneratedFilters["status"]; label: string }[] = [
  { value: "all", label: "All" },
  { value: "DRAFT", label: "Draft" },
  { value: "FINALIZED", label: "Finalized" },
  { value: "ARCHIVED", label: "Archived" },
];

export function GeneratedStatusChips({ filters }: { filters: GeneratedFilters }) {
  return (
    <nav className="chips" aria-label="Filter by status">
      {STATUS_CHOICES.map((choice) => (
        <Link
          key={choice.value}
          href={generatedListHref({ ...filters, status: choice.value })}
          className={cx("chip", filters.status === choice.value && "on")}
          aria-current={filters.status === choice.value ? "page" : undefined}
        >
          {choice.label}
        </Link>
      ))}
    </nav>
  );
}

