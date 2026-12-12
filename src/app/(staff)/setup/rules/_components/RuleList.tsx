import Link from "next/link";
import { Pill } from "@/components/ui";
import type { RuleListRow } from "../_lib/rule-list-row";

// The left card of Deadline rules (mockup): one button-row per rule with its authority and due rule, and a pill for
// its published version, plus "Draft" while it has unpublished changes. The picked rule is shaded and shows on the right.
export function RuleList({ rows, selectedId }: { rows: RuleListRow[]; selectedId: string }) {
  return (
    <section className="card flush rule-list" aria-label="Deadline rules">
      {rows.map((row) => (
        <Link
          key={row.id}
          href={"/setup/rules?rule=" + row.id}
          scroll={false}
          className={row.id === selectedId ? "li boxed rule-pick on" : "li boxed rule-pick"}
          aria-current={row.id === selectedId ? "true" : undefined}
        >
          <b>{row.name}</b>
          <span className="rule-sub">{row.plainRule ? row.authority + " · " + row.plainRule : row.authority}</span>
          <span className="acts">
            {row.currentVersion === null ? <Pill tone="grey">Not published</Pill> : <Pill tone="green">{"Published v" + row.currentVersion}</Pill>}
            {row.hasDraft ? <Pill tone="amber">Draft</Pill> : null}
          </span>
        </Link>
      ))}
    </section>
  );
}
