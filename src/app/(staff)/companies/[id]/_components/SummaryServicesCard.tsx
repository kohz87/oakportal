import { Card, ListRow, Pill } from "@/components/ui";
import { dateText } from "@/lib/labels/date-text";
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
          return (
            <ListRow
              key={s.id}
              href={"/services?service=" + s.id}
              title={s.serviceName}
              subtitle={s.familyName + (next ? " · next " + dateText(next.dueDay) : "")}
              right={<Pill tone={view.tone}>{view.label}</Pill>}
            />
          );
        })}
        {services.length === 0 ? <div className="empty">No services yet</div> : null}
      </div>
    </Card>
  );
}
