import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SelectInput } from "@/components/ui/SelectInput";
import { cx } from "@/components/ui/cx";
import { countNoun } from "@/lib/labels/count-noun";

// blanks: null while they are not known.
export type SwitchItem = { id: string; name: string; blanks: number | null };

export interface DocumentSwitchProps {
  companies: readonly SwitchItem[];
  documents: readonly SwitchItem[];
  companyId: string;
  templateId: string;
  onCompany: (id: string) => void;
  onDocument: (id: string) => void;
}

const MAX_BUTTONS = 5;

// Which document of the batch is on the screen: a list of the companies when there are more than one, and a button for each of the company's documents with
// the number of its blanks, or a check mark when it has none. Many documents are a list too, as are all on a phone.
export function DocumentSwitch({ companies, documents, companyId, templateId, onCompany, onDocument }: DocumentSwitchProps) {
  const option = ({ id, name, blanks }: SwitchItem) => ({ value: id, label: name + (blanks === null ? "" : " · " + (blanks > 0 ? countNoun(blanks, "blank") : "✓ Complete")) });
  const pick = (label: string, items: readonly SwitchItem[], value: string, onPick: (id: string) => void, className = "") => {
    const blanks = items.find((item) => item.id === value)?.blanks ?? null;
    return (
      <span className={cx("doc-pick", className, blanks !== null && (blanks > 0 ? "doc-pick-open" : "doc-pick-done"))}>
        <SelectInput aria-label={label} value={value} options={items.map(option)} onChange={(event) => onPick(event.target.value)} />
      </span>
    );
  };
  if (companies.length < 2 && documents.length < 2) return null;
  return (
    <div className="doc-switch">
      {companies.length > 1 ? pick("Company", companies, companyId, onCompany) : null}
      {documents.length > 1 ? pick("Document", documents, templateId, onDocument, documents.length > MAX_BUTTONS ? "" : "doc-switch-short") : null}
      {documents.length > 1 && documents.length <= MAX_BUTTONS ? (
        <div className="doc-switch-buttons"><SegmentedControl label="Document" value={templateId} onChange={onDocument} items={documents.map(({ id, name, blanks }) => ({ value: id, label: name, ...(blanks === null ? {} : { mark: blanks > 0 ? { tone: "orange", text: String(blanks), label: countNoun(blanks, "blank") } : { tone: "green", text: "✓", label: "complete" } }) }))} /></div>
      ) : null}
    </div>
  );
}
