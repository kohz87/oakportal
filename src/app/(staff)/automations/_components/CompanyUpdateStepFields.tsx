import { Button, FieldWarning, SelectInput, TextInput, TogglePill } from "@/components/ui";
import { COMPANY_FIELD_LABEL } from "@/server/automations/actions/records/company-field-labels";
import { companySourceText } from "../_lib/company-source-text";
import { splitCompanySource } from "../_lib/split-company-source";

export interface CompanyUpdateRow {
  companyField: string;
  source: string;
}

export interface CompanyUpdateStepFieldsProps {
  rows: readonly CompanyUpdateRow[];
  autoApply: "off" | "fill_blank";
  readOnly: boolean;
  onRowsChange: (rows: CompanyUpdateRow[]) => void;
  onAutoApplyChange: (autoApply: "off" | "fill_blank") => void;
}

// Where each company field's new value comes from: fixed text, the day the signing was completed, a signer's field, or a placeholder of
// the signing's documents. A form question source is not offered: it is not read yet.
const SOURCE_KINDS = [
  { value: "const", label: "Fixed text" },
  { value: "completedAt", label: "The day the signing was completed" },
  { value: "envelopeField", label: "A field a signer filled in (its label)" },
  { value: "placeholder", label: "A placeholder in the document (its key)" },
];

// One row per company field: the field, where its value comes from, and the value box for that source. Auto-apply is the same switch as
// the records step: blank company fields only, with the same warning.
export function CompanyUpdateStepFields({ rows, autoApply, readOnly, onRowsChange, onAutoApplyChange }: CompanyUpdateStepFieldsProps) {
  const fieldOptions = Object.entries(COMPANY_FIELD_LABEL).map(([value, label]) => ({ value, label }));
  const update = (index: number, patch: Partial<CompanyUpdateRow>) => onRowsChange(rows.map((row, at) => (at === index ? { ...row, ...patch } : row)));
  return (
    <div className="stack">
      {rows.map((row, index) => {
        const { kind, text } = splitCompanySource(row.source);
        return (
          <div key={index} className="row">
            <SelectInput
              aria-label={"Company field " + (index + 1)}
              disabled={readOnly}
              value={row.companyField}
              options={fieldOptions}
              onChange={(event) => update(index, { companyField: event.target.value })}
            />
            <SelectInput
              aria-label={"Where the value for field " + (index + 1) + " comes from"}
              disabled={readOnly}
              value={kind}
              // A form answer is only listed when a saved row already names one: it cannot be chosen here.
              options={kind === "answer" ? [...SOURCE_KINDS, { value: "answer", label: "A form answer (not supported: choose another)" }] : SOURCE_KINDS}
              onChange={(event) => update(index, { source: companySourceText(event.target.value, "") })}
            />
            {kind === "completedAt" ? null : (
              <TextInput
                aria-label={"Value or name for field " + (index + 1)}
                disabled={readOnly}
                maxLength={200}
                value={text}
                onChange={(event) => update(index, { source: companySourceText(kind, event.target.value) })}
              />
            )}
            {readOnly ? null : (
              <Button variant="ghost" onClick={() => onRowsChange(rows.filter((_, at) => at !== index))}>
                Remove
              </Button>
            )}
          </div>
        );
      })}
      {readOnly ? null : (
        <Button variant="ghost" onClick={() => onRowsChange([...rows, { companyField: fieldOptions.find((option) => !rows.some((row) => row.companyField === option.value))?.value ?? "company.name", source: companySourceText("const", "") }])}>
          Add a company field
        </Button>
      )}
      <TogglePill
        label="Fill in empty fields automatically"
        description="Industry code or registration date, only where empty."
        checked={autoApply === "fill_blank"}
        disabled={readOnly}
        onChange={(checked) => onAutoApplyChange(checked ? "fill_blank" : "off")}
      />
      {autoApply === "fill_blank" ? (
        <FieldWarning>Fills these in without a person checking. Everything else goes to intake.</FieldWarning>
      ) : null}
    </div>
  );
}
