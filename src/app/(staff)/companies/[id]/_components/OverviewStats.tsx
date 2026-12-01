import { Stat, StatRow } from "@/components/ui";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";
import { periodLabel } from "../../../deadlines/_lib/period-label";
import { dateText } from "@/lib/labels/date-text";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import { countOpenOccurrences } from "@/server/billing/list/count-open-occurrences";
import type { OverviewData } from "./load-overview-data";

export interface OverviewStatsProps {
  companyId: string;
  data: OverviewData;
}

const DASH = "—";

// The four figures across the top of the overview (mockup): next filing (ringed), open tasks, envelopes and open billing.
// Each opens where its detail lives. A figure the person cannot read shows a dash.
export function OverviewStats({ companyId, data }: OverviewStatsProps) {
  const base = "/companies/" + companyId + "?tab=";
  const next = data.deadlines?.[0];
  const openTasks = data.tasks ? data.tasks.rows.filter((t) => t.status !== "COMPLETED" && t.status !== "CANCELLED").length : null;
  const envelopes = data.envelopes;
  const completed = envelopes ? envelopes.rows.filter((e) => e.status === "COMPLETED").length : 0;
  const open = data.billing ? data.billing.filter((b) => b.status === "OPEN") : null;
  const openCount = data.billing ? countOpenOccurrences(data.billing) : 0;
  const openCents = open ? open.reduce((sum, b) => sum + b.amountCents, 0) : 0;
  return (
    <StatRow min={200}>
      <Stat
        hero
        label="Next filing"
        value={data.deadlines ? (next ? dateText(next.dueDay) : "None") : DASH}
        sub={next ? shortFilingLabel(next.ruleCode ?? null, next.ruleName ?? "Deadline") + (next.periodKey ? ", " + periodLabel(next.periodKey, null, next.ruleCode ?? null) : "") : data.deadlines ? "No open deadlines" : ""}
        href={base + "services"}
      />
      <Stat label="Open tasks" value={openTasks ?? DASH} sub="In pipelines" href={"/tasks?company=" + companyId} />
      <Stat label="Envelopes" value={envelopes ? envelopes.total : DASH} sub={completed + " completed"} href={base + "signing"} />
      <Stat
        label="Open billing"
        value={open ? formatMoneyCents(openCents, "SGD") : DASH}
        sub={openCount + (openCount === 1 ? " open occurrence" : " open occurrences")}
        href={base + "billing"}
      />
    </StatRow>
  );
}
