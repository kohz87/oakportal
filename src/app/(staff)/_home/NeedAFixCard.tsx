import { ButtonLink } from "@/components/ui";
import type { SectionResult } from "@/server/home/home-item";
import { HomeItemRow } from "./HomeItemRow";
import { HomeSummaryCard } from "./HomeSummaryCard";

export interface NeedAFixCardProps {
  section: SectionResult;
  connected: boolean;
}

export function NeedAFixCard({ section, connected }: NeedAFixCardProps) {
  return (
    <HomeSummaryCard
      count={section.count}
      countColour="var(--red)"
      title="Need a fix"
      hasRows={section.items.length > 0}
      empty="Nothing needs a fix."
      footer={
        <>
          <ButtonLink href="/deadlines" variant="ghost" size="sm">
            Deadlines
          </ButtonLink>
          <ButtonLink href="/tasks" variant="ghost" size="sm">
            Tasks
          </ButtonLink>
          <ButtonLink href="/money/billing" variant="ghost" size="sm">
            Billing
          </ButtonLink>
        </>
      }
    >
      {section.items.map((item) => (
        <HomeItemRow key={item.id} item={item} connected={connected} actionLabel="Fix" />
      ))}
    </HomeSummaryCard>
  );
}
