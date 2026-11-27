import { Card, ListRow, Pill } from "@/components/ui";
import { shortFilingLabel } from "../../../deadlines/_lib/short-filing-label";
import { dateText } from "@/lib/labels/date-text";
import { cadenceLabel } from "./cadence-label";
import { serviceStatusView } from "../../../services/_lib/service-status";
import type { OverviewData } from "./load-overview-data";

export interface SummaryServicesCardProps {
  data: OverviewData;
}

// "Services" (mockup): what the firm is engaged for, with the next deadline of each service and its status.
export function SummaryServicesCard({ data }: SummaryServicesCardProps) {
  const services = (data.services ?? []).filter((s) => s.status !== "ENDED").slice(0, 4);
  return (
    <Card title="Services" subtitle="What the firm is engaged for">
      <div className="list">
        {services.map((s) => {
          const view = serviceStatusView(s.status);
          const next = data.deadlines?.find((d) => d.serviceName === s.serviceName);
          const first = data.fees?.find((f) => f.clientServiceId === s.id)?.lines[0];
          const nextText = next
            ? shortFilingLabel(next.ruleCode ?? null, next.ruleName ?? null) + (next.timing === "OVERDUE" ? " overdue" : ", " + dateText(next.dueDay))
            : "";
          return (
            <ListRow
              key={s.id}
              href={"/services?service=" + s.id}
              title={s.serviceName}
              subtitle={(first ? cadenceLabel(first.billingFrequency) : s.familyName) + (nextText ? " · next " + nextText : "")}
              right={<Pill tone={view.tone}>{view.label}</Pill>}
            />
          );
        })}
        {services.length === 0 ? <div className="empty">No services yet</div> : null}
      </div>
    </Card>
  );
}
