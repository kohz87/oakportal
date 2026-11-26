import { Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { fyeLabel } from "@/lib/labels/fye-label";

export interface ComplianceCardProps {
  view: CompanyView;
}

// The dates that drive the filing calendar, and the tax and charity registrations.
export function ComplianceCard({ view }: ComplianceCardProps) {
  const c = view.company;
  const gst = c.isGstRegistered
    ? "Registered" + (c.gstRegistrationNumber ? ", " + c.gstRegistrationNumber : "")
    : "Not registered";
  const charity = c.isRegisteredCharity ? "Yes" + (c.charityUEN ? ", UEN " + c.charityUEN : "") : "No";
  return (
    <Card title="Compliance" subtitle="Dates that drive the filing calendar">
      <KeyValue
        pairs={[
          ["Financial year end", fyeLabel(c.financialYearEndDay, c.financialYearEndMonth) ?? "Not set"],
          ["Last AGM", dateText(c.lastAgmDate)],
          ["Last annual return filed", dateText(c.lastArFiledDate)],
          ["Accounts due", dateText(c.accountsDueDate)],
          ["GST", gst],
          ["Registered charity", charity],
        ]}
      />
    </Card>
  );
}
