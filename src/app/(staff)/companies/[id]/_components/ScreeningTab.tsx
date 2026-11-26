import { Card, KeyValue, Pill, StatusPill } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { riskText } from "@/lib/labels/risk-text";
import { riskTone } from "@/lib/labels/risk-tone";
import { SetRiskForm } from "./SetRiskForm";

export interface ScreeningTabProps {
  companyId: string;
  view: CompanyView;
}

// Risk rating and the last screening status. A status that is not clear is never shown as clear.
export function ScreeningTab({ companyId, view }: ScreeningTabProps) {
  const c = view.company;
  return (
    <>
      <Card title="Screening" subtitle="A possible match is never shown as clear">
        <KeyValue
          pairs={[
            ["Risk rating", <Pill key="risk" tone={riskTone(c.riskRating)}>{riskText(c.riskRating)}</Pill>],
            ["Screening status", <StatusPill key="status" status={c.screeningStatus ?? "Not run"} />],
            ["Last screened", dateText(c.screenedAt)],
          ]}
        />
        <p className="co-hint">Running a Sentroweb check from this page is not available yet.</p>
      </Card>
      <Card title="Set risk rating" subtitle="Recorded in the audit history">
        <SetRiskForm companyId={companyId} riskRating={c.riskRating} />
      </Card>
    </>
  );
}
