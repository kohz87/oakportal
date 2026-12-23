import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { SelectInput } from "@/components/ui/SelectInput";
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
// the number of its blanks. Many documents are a list too, as are all on a phone.
export function DocumentSwitch({ companies, documents, companyId, templateId, onCompany, onDocument }: DocumentSwitchProps) {
  const option = ({ id, name, blanks }: SwitchItem) => ({ value: id, label: name + (blanks ? " · " + countNoun(blanks, "blank") : "") });
  if (companies.length < 2 && documents.length < 2) return null;
  return (
    <div className="doc-switch">
      {companies.length > 1 ? <SelectInput aria-label="Company" value={companyId} options={companies.map(option)} onChange={(event) => onCompany(event.target.value)} /> : null}
      {documents.length > 1 ? (
        <SelectInput className={documents.length > MAX_BUTTONS ? undefined : "doc-switch-short"} aria-label="Document" value={templateId} options={documents.map(option)} onChange={(event) => onDocument(event.target.value)} />
      ) : null}
      {documents.length > 1 && documents.length <= MAX_BUTTONS ? (
        <div className="doc-switch-buttons"><SegmentedControl label="Document" value={templateId} onChange={onDocument} items={documents.map(({ id, name, blanks }) => ({ value: id, label: name, ...(blanks ? { count: blanks, countLabel: countNoun(blanks, "blank") } : {}) }))} /></div>
      ) : null}
    </div>
  );
}
