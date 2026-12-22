import { Field, TextInput, TogglePill } from "@/components/ui";
import type { FieldValidation } from "@/lib/forms/validation/field-validation";
import { foldMimeTypes } from "@/lib/uploads/fold-mime-types";
import { FORM_UPLOAD_TYPES } from "@/lib/uploads/form-upload-types";

export interface RulesUploadFieldsProps {
  rules: FieldValidation;
}

// The upload limits of a file question: the largest file, several files, and the types taken. A stored limit above 25 MB is
// shown with a note that Oakportal holds it to 25 MB. Types the editor does not offer are kept as hidden fields.
export function RulesUploadFields({ rules }: RulesUploadFieldsProps) {
  // Nothing stored shows an empty box (the standard 25 MB is its hint), so a plain save never writes the standard size.
  const size = rules.maxFileSizeMb;
  const stored = rules.allowedMimeTypes;
  // An alias ("image/jpg") or "image/*" ticks the real types; a type Oakportal cannot check is kept as stored.
  const { known, other } = foldMimeTypes(stored);
  const isOn = (type: (typeof FORM_UPLOAD_TYPES)[number]) => (stored.length === 0 ? type.byDefault : known.includes(type.mime));
  return (
    <div className="stack">
      <Field label="Largest file (MB)">
        <TextInput type="number" min={1} max={size !== null && size > 25 ? undefined : 25} step={1} name="rule:maxFileSizeMb" defaultValue={size ?? ""} placeholder="25" />
      </Field>
      {size !== null && size > 25 ? <p className="foot-note">Oakportal holds this question to 25 MB.</p> : null}
      <TogglePill name="rule:allowMultipleFiles" value="on" label="Allow several files" defaultChecked={rules.allowMultipleFiles} />
      <input type="hidden" name="rule-set:allowMultipleFiles" value="1" />
      <div className="stack tight">
        <p className="label">Accepted file types</p>
        {FORM_UPLOAD_TYPES.map((type) => (
          <TogglePill key={type.mime} name={"rule-type:" + type.mime} value="on" label={type.label} defaultChecked={isOn(type)} />
        ))}
      </div>
      <input type="hidden" name="rule-set:allowedMimeTypes" value="1" />
      {other.map((mime) => (
        <input key={mime} type="hidden" name="kept-type" value={mime} />
      ))}
    </div>
  );
}
