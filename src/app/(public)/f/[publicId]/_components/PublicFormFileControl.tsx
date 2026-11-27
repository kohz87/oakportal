import { Button } from "@/components/ui";
import { fileInputName } from "@/server/forms/public/file-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";

export interface PublicFormFileControlProps {
  field: PublicFormField;
  storedName: string | null;
  uploadUrl: string;
  id: string;
  aria: PublicFieldAria;
}

// A file question. A file kept on the draft is listed; a new file can be uploaded now or sent with the submission.
export function PublicFormFileControl({ field, storedName, uploadUrl, id, aria }: PublicFormFileControlProps) {
  return (
    <div className="pub-file">
      {storedName ? (
        <div className="li">
          <span className="a">
            <b>{storedName}</b>
            <span>Kept with your saved answers</span>
          </span>
        </div>
      ) : null}
      <input
        id={id}
        type="file"
        className="input"
        name={fileInputName(field.key)}
        accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
        required={field.isRequired && storedName === null}
        {...aria}
      />
      <p className="foot-note">PDF, PNG, JPEG, DOCX or XLSX, up to 25 MB. A phone photo works.</p>
      <Button type="submit" name="fieldKey" value={field.key} formAction={uploadUrl} formNoValidate size="sm" icon="upload">
        Upload this file
      </Button>
    </div>
  );
}
