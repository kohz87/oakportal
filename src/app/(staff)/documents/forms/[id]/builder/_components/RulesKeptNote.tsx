import { foldMimeTypes } from "@/lib/uploads/fold-mime-types";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";

export interface RulesKeptNoteProps {
  rules: FieldValidation;
}

// The imported rules this tab does not edit, in plain words: formula bounds and an offset that depends on another answer. They stay
// as they are when the question is saved. Shows nothing when there are none.
export function RulesKeptNote({ rules }: RulesKeptNoteProps) {
  const kept: string[] = [];
  if (rules.minFormula || rules.maxFormula || rules.equalFormula) kept.push("Formula bounds (not checked on the form)");
  if (rules.minDateOffsetDaysWhen || rules.maxDateOffsetDaysWhen) kept.push("A date offset that depends on another answer");
  if (rules.uploadFileNameTemplate) kept.push("A file name pattern for uploaded files");
  const unchecked = foldMimeTypes(rules.allowedMimeTypes).other;
  if (unchecked.length > 0) kept.push("File types Oakportal cannot check: " + unchecked.join(", "));
  if (kept.length === 0) return null;
  return (
    <div className="stack">
      <p className="label">Kept from the imported form</p>
      <ul className="foot-note">
        {kept.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
