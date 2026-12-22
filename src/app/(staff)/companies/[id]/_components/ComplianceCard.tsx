import { Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { acraFirstDateText } from "./acra-first-date-text";

export interface ComplianceCardProps {
  view: CompanyView;
}

// The dates that drive the filing calendar, and the tax and charity registrations. ACRA is the source of truth for the two dates it supplies;
// it does not supply the last AGM, so that row shows only when we hold a date.
export function ComplianceCard({ view }: ComplianceCardProps) {
  const c = view.company;
  const gst = c.isGstRegistered
    ? "Registered" + (c.gstRegistrationNumber ? ", " + c.gstRegistrationNumber : "")
    : "Not registered";
  const acra = view.verification.acra;
  const charity = c.isRegisteredCharity ? "Yes" + (c.charityUEN ? ", UEN " + c.charityUEN : "") : "No";
  return (
    <Card title="Registrations and dates" subtitle="Dates that drive the filing calendar">
      <KeyValue
        pairs={[
          ["Former name", c.formerName ?? "None"],
          ["Name changed on", dateText(c.dateOfNameChange)],
          ["Display alias", c.displayAlias ?? "Not set"],
          ["Status date", dateText(c.statusDate)],
          ["Registered", dateText(c.registrationDate)],
          ...(c.lastAgmDate ? ([["Last AGM", dateText(c.lastAgmDate)]] as const) : []),
          ["Last annual return filed", acraFirstDateText(!!acra, acra?.annualReturnDate, dateText(c.lastArFiledDate))],
          ["Accounts due", acraFirstDateText(!!acra, acra?.accountDueDate, dateText(c.accountsDueDate))],
          ...(acra ? ([["ACRA data as of", dateText(acra.dataAsOf)]] as const) : []),
          ["GST", gst],
          ["Registered charity", charity],
        ]}
      />
    </Card>
  );
}
