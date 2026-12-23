import { SelectInput } from "@/components/ui/SelectInput";
import { cx } from "@/components/ui/cx";
import { countNoun } from "@/lib/labels/count-noun";

export interface CompanySwitchProps {
  /** blanks: of all its documents; null while they are not known. */
  companies: readonly { id: string; name: string; blanks: number | null }[];
  companyId: string;
  onCompany: (id: string) => void;
}

// Whose documents are on the screen: a list of the companies when there are more than one, each with the number of its blanks or a check mark.
export function CompanySwitch({ companies, companyId, onCompany }: CompanySwitchProps) {
  if (companies.length < 2) return null;
  const blanks = companies.find(({ id }) => id === companyId)?.blanks ?? null;
  return (
    <div className="doc-switch">
      <span className={cx("doc-pick", blanks !== null && (blanks > 0 ? "doc-pick-open" : "doc-pick-done"))}>
        <SelectInput
          aria-label="Company"
          value={companyId}
          options={companies.map((one) => ({ value: one.id, label: one.name + (one.blanks === null ? "" : " · " + (one.blanks > 0 ? countNoun(one.blanks, "blank") : "✓ Complete")) }))}
          onChange={(event) => onCompany(event.target.value)}
        />
      </span>
    </div>
  );
}
