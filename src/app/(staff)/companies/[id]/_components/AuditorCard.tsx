import { Card, EmptyState, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";

export interface AuditorCardProps {
  view: CompanyView;
}

export function AuditorCard({ view }: AuditorCardProps) {
  const auditor = view.auditor;
  return (
    <Card title="Auditor" subtitle="Appointed auditor">
      {auditor ? (
        <KeyValue
          pairs={[
            ["Name", auditor.name],
            ["Address", auditor.address ?? "Not set"],
            ["Appointed", dateText(auditor.appointmentDate)],
          ]}
        />
      ) : (
        <EmptyState title="No auditor recorded" />
      )}
    </Card>
  );
}
