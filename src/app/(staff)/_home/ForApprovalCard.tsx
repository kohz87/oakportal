import { ButtonLink } from "@/components/ui";
import type { SectionResult } from "@/server/home/home-item";
import { HomeItemRow } from "./HomeItemRow";
import { HomeSummaryCard } from "./HomeSummaryCard";

export interface ForApprovalCardProps {
  section: SectionResult;
  connected: boolean;
}

export function ForApprovalCard({ section, connected }: ForApprovalCardProps) {
  return (
    <HomeSummaryCard
      count={section.count}
      countColour="var(--ink)"
      title="For approval"
      hasRows={section.items.length > 0}
      empty="Nothing is waiting for approval."
      footer={
        <ButtonLink href="/documents/intake" variant="ghost" size="sm">
          Open the intake inbox
        </ButtonLink>
      }
    >
      {section.items.map((item) => (
        <HomeItemRow key={item.id} item={item} connected={connected} actionLabel="Review" />
      ))}
    </HomeSummaryCard>
  );
}
