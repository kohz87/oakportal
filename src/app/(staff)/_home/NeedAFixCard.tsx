import Link from "next/link";
import type { SectionResult } from "@/server/home/home-item";
import { HomeItemRow } from "./HomeItemRow";
import { HomeSummaryCard } from "./HomeSummaryCard";
import { needAFixRow } from "./need-a-fix-row";

export interface NeedAFixCardProps {
  section: SectionResult;
  connected: boolean;
  /** True when the Start here hero already shows one item. */
  hasTop: boolean;
}

export function NeedAFixCard({ section, connected, hasTop }: NeedAFixCardProps) {
  return (
    <HomeSummaryCard
      count={section.count}
      tone="red"
      title={hasTop ? "More that need a fix" : "Need a fix"}
      hasRows={section.items.length > 0}
      hint="Counts overdue deadlines and tasks, tasks due today, billing gaps, duplicated charges and failed files, envelopes or imports. The Work badge counts only overdue deadlines and tasks."
      empty="Nothing else is late."
      footer={
        <>
          <Link href="/deadlines">Deadlines</Link> · <Link href="/tasks">Tasks</Link>
        </>
      }
    >
      {section.items.map((item) => {
        const row = needAFixRow(item);
        return <HomeItemRow key={item.id} item={item} connected={connected} actionLabel={row.action} title={row.title} context={row.context} />;
      })}
    </HomeSummaryCard>
  );
}
