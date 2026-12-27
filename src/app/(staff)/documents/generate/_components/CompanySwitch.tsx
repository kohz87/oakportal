import { SelectInput } from "@/components/ui/SelectInput";
import { cx } from "@/components/ui/cx";
import type { CompanyStanding } from "../_lib/company-standing";

export interface CompanySwitchProps {
  companies: readonly ({ id: string; name: string } & CompanyStanding)[];
  companyId: string;
  onCompany: (id: string) => void;
}

// Whose documents are on the screen: a list of the companies when there are more than one, each with how its documents stand.
export function CompanySwitch({ companies, companyId, onCompany }: CompanySwitchProps) {
  if (companies.length < 2) return null;
  const options = companies.map(({ id, name, said }) => ({ value: id, label: name + (said === null ? "" : " · " + said) }));
  const mark = companies.find(({ id }) => id === companyId)?.mark;
  return (
    <div className="doc-switch">
      <span className={cx("doc-pick", mark === "open" && "doc-pick-open", mark === "done" && "doc-pick-done")}>
        <SelectInput aria-label="Company" title={options.find(({ value }) => value === companyId)?.label} value={companyId} options={options} onChange={(event) => onCompany(event.target.value)} />
      </span>
    </div>
  );
}
