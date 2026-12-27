import { Card, KeyValue, Pill } from "@/components/ui";
import { agreementStatusView } from "@/app/(staff)/money/agreements/_lib/agreement-status-view";
import { dateText } from "@/lib/labels/date-text";
import { agreementEffectiveText } from "../../_lib/agreement-effective-text";
import type { AgreementPeople } from "@/server/agreements/load-who-signs-agreement";
import type { AgreementView } from "@/server/agreements/to-agreement-view";

// The agreement's terms: status, dates, the companies it covers, and who represents and signs for the client (load-who-signs-agreement.ts).
export function AgreementSummaryCard({ view, people }: { view: AgreementView; people: AgreementPeople }) {
  const status = agreementStatusView(view.status, view.activatedAt);
  return (
    <Card title="Agreement" subtitle={view.primaryCompanyName}>
      <div className="money-badges">
        <Pill tone={status.tone}>{status.label}</Pill>
      </div>
      <KeyValue
        pairs={[
          ["Agreement date", dateText(view.agreementDate)],
          ["Effective", agreementEffectiveText(view)],
          ["Term", view.termMonths + (view.termMonths === 1 ? " month" : " months")],
          ["Companies covered", view.entities.map((entity) => entity.name).join(", ")],
          ["Authorised representatives", people.representatives.map((rep) => rep.name + (rep.role ? " (" + rep.role + ")" : "")).join(", ") || "None"],
          ["Signers", people.signers.join(", ") || "None"],
        ]}
      />
    </Card>
  );
}
