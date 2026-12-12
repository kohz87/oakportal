import { Card, ListRow, Pill } from "@/components/ui";
import type { Ctx } from "@/lib/ctx/types";
import { getScreeningSummary } from "@/server/companies/get-screening-summary";
import { loadIfPermitted } from "../_lib/load-if-permitted";

export interface ScreeningKycCardProps {
  ctx: Ctx;
}

// Side card on the Companies page (mockup "Screening and KYC"): possible Sentroweb matches and the high-risk count.
export async function ScreeningKycCard({ ctx }: ScreeningKycCardProps) {
  const summary = await loadIfPermitted(() => getScreeningSummary(ctx));
  if (summary === null) return null;
  const first = summary.possible[0];
  return (
    <Card title="Screening and KYC" subtitle="From Sentroweb checks">
      <div className="list">
        <ListRow
          title="Possible matches"
          subtitle={first ? summary.possible.map((c) => c.name).join(", ") : summary.screened ? "None" : "No screening has run yet"}
          right={<Pill tone={summary.possible.length > 0 ? "amber" : "grey"}>{String(summary.possible.length)}</Pill>}
          href={summary.possible.length === 1 && first ? "/companies/" + first.id + "?tab=screening" : undefined}
        />
        <ListRow
          title="High-risk clients"
          subtitle="KYC refresh every year"
          right={<Pill tone={summary.highRiskCount > 0 ? "red" : "grey"}>{String(summary.highRiskCount)}</Pill>}
        />
      </div>
    </Card>
  );
}
