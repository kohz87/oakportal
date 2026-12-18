import { Stat, StatRow } from "@/components/ui";
import { openBillingSummary } from "./open-billing-summary";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";
import { periodLabel } from "../../../deadlines/_lib/period-label";
import { dateText } from "@/lib/labels/date-text";
import { deadlineNextAction } from "@/lib/deadlines/deadline-next-action";
import { formatMoneyCents } from "@/lib/time/format-money-cents";
import type { OverviewData } from "./load-overview-data";

export interface OverviewStatsProps {
  companyId: string;
  data: OverviewData;
}

const DASH = "—";

// The four figures across the top of the overview (mockup): next filing (ringed), open tasks, open envelopes and open billing.
// Each opens where its detail lives. A figure the person cannot read shows a dash.
export function OverviewStats({ companyId, data }: OverviewStatsProps) {
  const base = "/companies/" + companyId + "?tab=";
  const next = data.deadlines?.[0];
  const overdue = next?.timing === "OVERDUE";
  const action = next && overdue ? deadlineNextAction(next) : null;
  const filing = next ? shortFilingLabel(next.ruleCode ?? null, next.ruleName ?? "Deadline") + (next.periodKey ? ", " + periodLabel(next.periodKey, null, next.ruleCode ?? null) : "") : "";
  const late = overdue ? " · overdue" + (action && action.kind !== "file" ? " · " + action.label : "") : "";
  const openTasks = data.tasks ? data.tasks.open : null;
  const envelopes = data.envelopes;
  const openEnvelopes = envelopes ? envelopes.counts.wait : null;
  const billing = data.billing ? openBillingSummary(data.billing) : null;
  return (
    <StatRow min={200}>
      <Stat
        hero
        tone={overdue ? "red" : undefined}
        label={overdue ? "Overdue filing" : "Next filing"}
        value={data.deadlines ? (next ? dateText(next.dueDay) : "None") : DASH}
        sub={next ? filing + late : data.deadlines ? "No open deadlines" : ""}
        href={base + "services"}
      />
      <Stat label="Open tasks" value={openTasks ?? DASH} sub="In pipelines" href={base + "tasks"} />
      <Stat
        label={openEnvelopes === 1 ? "Open envelope" : "Open envelopes"}
        value={openEnvelopes ?? DASH}
        sub={envelopes ? envelopes.counts.done + " completed" : ""}
        href={base + "signing"}
      />
      <Stat
        label="Open billing"
        value={billing ? formatMoneyCents(billing.cents, "SGD") : DASH}
        sub={billing ? billing.count + (billing.count === 1 ? " open occurrence" : " open occurrences") : ""}
        href={base + "billing"}
      />
    </StatRow>
  );
}
