import type { UploadOptionsValue } from "../../_components/financial/FinancialUploadOptionsPanel";

export interface UploadChoiceChipsProps {
  value: UploadOptionsValue;
  disabled: boolean;
  /** False with no AI connector: reading is not an option, so only the merge choice shows. */
  hasAi: boolean;
  onChange: (patch: Partial<UploadOptionsValue>) => void;
}

// The yes-or-no choices under the drop zone: merge the files into one PDF, and (when an AI connector is set up) upload without AI extraction.
export function UploadChoiceChips({ value, disabled, hasAi, onChange }: UploadChoiceChipsProps) {
  return (
    <div className="chips">
      <label className="chip row-center">
        <input type="checkbox" checked={value.merge} disabled={disabled} onChange={(event) => onChange({ merge: event.target.checked })} />
        Merge into one PDF
      </label>
      {hasAi ? (
        <label className="chip row-center">
          <input
            type="checkbox"
            checked={value.aiMode === "NONE"}
            disabled={disabled}
            onChange={(event) => onChange({ aiMode: event.target.checked ? "NONE" : "AUTO" })}
          />
          Upload without AI extraction
        </label>
      ) : null}
    </div>
  );
}
