import Link from "next/link";
import type { DueThisWeek } from "@/server/home/list-due-this-week";
import { HomeDayGroups } from "./HomeDayGroups";
import { HomeSummaryCard } from "./HomeSummaryCard";

export interface DueThisWeekCardProps {
  week: DueThisWeek;
  connected: boolean;
}

export function DueThisWeekCard({ week, connected }: DueThisWeekCardProps) {
  return (
    <HomeSummaryCard
      count={week.count}
      title="Due this week"
      hasRows={week.groups.length > 0}
      empty="Nothing due before the end of this week."
      footer={<Link href="/deadlines">All deadlines →</Link>}
    >
      <HomeDayGroups groups={week.groups} connected={connected} />
    </HomeSummaryCard>
  );
}
