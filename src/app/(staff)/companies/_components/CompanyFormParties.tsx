import type { CompanyActionState } from "../_lib/company-action-state";
import { partyRowCount } from "../_lib/party-row-count";
import { ChargeRow } from "./ChargeRow";
import { OfficerRow } from "./OfficerRow";
import { RepeatableRows } from "./RepeatableRows";
import { ShareholderRow } from "./ShareholderRow";

// The optional officers, shareholders and charges of a new company, as rows the person adds one at a time.
// They are saved together with the company; one bad row saves nothing and its error shows on that row.
export function CompanyFormParties({ state }: { state: CompanyActionState }) {
  const { values, fieldErrors } = state;
  return (
    <>
      <RepeatableRows
        title="Officers"
        subtitle="Optional. Directors, secretary and others on record"
        noun="officer"
        initialCount={partyRowCount(values, "officers")}
        renderRow={(position) => <OfficerRow position={position} values={values} errors={fieldErrors} />}
      />
      <RepeatableRows
        title="Shareholders"
        subtitle="Optional. Who holds the shares"
        noun="shareholder"
        initialCount={partyRowCount(values, "shareholders")}
        renderRow={(position) => <ShareholderRow position={position} values={values} errors={fieldErrors} />}
      />
      <RepeatableRows
        title="Charges"
        subtitle="Optional. Charges registered over the company's assets"
        noun="charge"
        initialCount={partyRowCount(values, "charges")}
        renderRow={(position) => <ChargeRow position={position} values={values} errors={fieldErrors} />}
      />
    </>
  );
}
