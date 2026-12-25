import { countNoun } from "@/lib/labels/count-noun";
import { shortCompanyName } from "@/lib/labels/short-company-name";
import Link from "next/link";
import { EmptyState, Pager, Pill } from "@/components/ui";
import { cx } from "@/components/ui/cx";
import { formatRelativeDateTime } from "@/lib/time/format-relative-date-time";
import { intakeKindLabel } from "@/server/intake/intake-kind-label";
import { intakeKindTone } from "@/server/intake/intake-kind-tone";
import type { IntakeListItem } from "@/server/intake/list-intake-items";
import { intakeHref } from "../_lib/intake-href";

export interface IntakeListProps {
  items: IntakeListItem[];
  selectedId: string | null;
  source: IntakeListItem["kind"] | null;
  /** The page shown, the page size and how many items the source holds, for the pager under the list. */
  page: number;
  pageSize: number;
  total: number;
}

// One page of pending items, newest first. Each row links to its item, and the page scroll carries the long list.
export function IntakeList({ items, selectedId, source, page, pageSize, total }: IntakeListProps) {
  if (items.length === 0) {
    return (
      <section className="card flush intake-list">
        <EmptyState title={source === null ? "Nothing is waiting" : "Nothing from this source"} />
      </section>
    );
  }
  return (
    <section className="card flush intake-list">
      {items.map((item) => {
        const selected = item.id === selectedId;
        return (
          <Link
            key={item.id}
            href={intakeHref(source, item.id, page)}
            className={cx("li", "li-link", "intake-row", selected && "on")}
            aria-current={selected ? "true" : undefined}
          >
            <span className="intake-row-top">
              <Pill tone={intakeKindTone(item.kind)}>{intakeKindLabel(item.kind, item.sourceName)}</Pill>
              {item.linkedByAutomation ? <Pill tone={intakeKindTone("AUTOMATION")}>{intakeKindLabel("AUTOMATION", item.linkedByAutomation)}</Pill> : null}
              <span className="s">{formatRelativeDateTime(item.createdAt)}</span>
            </span>
            <b>{item.title}</b>
            <span className="s">
              {[item.companyName ? shortCompanyName(item.companyName) : item.about, item.fieldCount > 0 ? countNoun(item.fieldCount, "field") : null].filter(Boolean).join(" · ")}
            </span>
          </Link>
        );
      })}
      <Pager page={page} pageSize={pageSize} total={total} baseHref={intakeHref(source)} noun={["item", "items"]} label="Intake pages" />
    </section>
  );
}
