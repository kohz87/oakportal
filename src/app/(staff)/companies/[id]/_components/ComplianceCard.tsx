import { Card, KeyValue } from "@/components/ui";
import type { CompanyView } from "./company-view";
import { dateText } from "@/lib/labels/date-text";
import { acraDateNote } from "./acra-date-note";
import { withAcraNote } from "./with-acra-note";

export interface ComplianceCardProps {
  view: CompanyView;
}

// The dates that drive the filing calendar, and the tax and charity registrations.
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
          ["Last AGM", dateText(c.lastAgmDate) + " · Not in ACRA data"],
          ["Last annual return filed", withAcraNote(dateText(c.lastArFiledDate), acraDateNote(c.lastArFiledDate, acra?.annualReturnDate))],
          ["Accounts due", withAcraNote(dateText(c.accountsDueDate), acraDateNote(c.accountsDueDate, acra?.accountDueDate))],
          ...(acra ? ([["ACRA data as of", dateText(acra.dataAsOf)]] as const) : []),
          ["GST", gst],
          ["Registered charity", charity],
        ]}
      />
    </Card>
  );
}
