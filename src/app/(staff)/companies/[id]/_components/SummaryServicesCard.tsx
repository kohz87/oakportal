import { Card, ListRow, Pill } from "@/components/ui";
import { cadenceLabel } from "./cadence-label";
import { nextDeadlineText } from "./next-deadline-text";
import { serviceStatusView } from "../../../services/_lib/service-status";
import type { OverviewData } from "./load-overview-data";

export interface SummaryServicesCardProps {
  data: OverviewData;
  className?: string;
}

// "Services" (mockup): what the firm is engaged for, with the next deadline of each service and its status.
export function SummaryServicesCard({ data, className }: SummaryServicesCardProps) {
  const services = (data.services ?? []).filter((s) => s.status !== "ENDED").slice(0, 4);
  return (
    <Card title="Services" subtitle="What the firm is engaged for" className={className}>
      <div className="list">
        {services.map((s) => {
          const view = serviceStatusView(s.status);
          const next = data.deadlines?.find((d) => d.serviceName === s.serviceName);
          const first = data.fees?.find((f) => f.clientServiceId === s.id)?.lines[0];
          const nextText = next ? nextDeadlineText(next) : "";
          return (
            <ListRow
              key={s.id}
              href={"/services?service=" + s.id}
              title={s.serviceName}
              subtitle={
                <>
                  {first ? cadenceLabel(first.billingFrequency) : s.familyName}
                  {nextText ? <span className={next?.timing === "OVERDUE" ? "due-late" : undefined}>{" · next " + nextText}</span> : null}
                </>
              }
              right={<Pill tone={view.tone}>{view.label}</Pill>}
            />
          );
        })}
        {services.length === 0 ? <div className="empty">No services yet</div> : null}
      </div>
    </Card>
  );
}
