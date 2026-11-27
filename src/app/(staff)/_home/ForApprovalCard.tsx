import Link from "next/link";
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
      title="For your approval"
      hasRows={section.items.length > 0}
      empty="Nothing waiting for approval."
      footer={<Link href="/documents/intake">Open the intake inbox →</Link>}
    >
      {section.items.map((item) => (
        <HomeItemRow key={item.id} item={item} connected={connected} actionLabel="Review" />
      ))}
    </HomeSummaryCard>
  );
}
