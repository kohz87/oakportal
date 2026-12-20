import { Button } from "@/components/ui";
import { fileInputName } from "@/server/forms/public/file-input-name";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { UploadLimits } from "@/server/forms/public/upload-limits";
import { uploadAccept } from "@/server/forms/public/upload-accept";
import type { PublicFieldAria } from "./public-field-aria";
import { publicFileHelperText } from "./public-file-helper-text";
import { PublicFormUploadedFile } from "./PublicFormUploadedFile";

export interface PublicFormFileControlProps {
  field: PublicFormField;
  /** The files the draft keeps for this question (one, or several when the question takes several). */
  uploads: DraftUpload[];
  limits: UploadLimits;
  uploadUrl: string;
  /** The route a Remove button posts to. */
  removeUrl: string;
  id: string;
  aria: PublicFieldAria;
}

// A file question. Files kept on the draft are listed with their size and a Remove button; new files can be uploaded now or sent
// with the submission. All plain form controls, so it works with script off.
export function PublicFormFileControl({ field, uploads, limits, uploadUrl, removeUrl, id, aria }: PublicFormFileControlProps) {
  const full = limits.multiple && uploads.length >= limits.maxFiles;
  return (
    <div className="pub-file">
      {uploads.map((upload) => (
        <PublicFormUploadedFile key={upload.uploadId} upload={upload} removeUrl={removeUrl} formKey={field.key} />
      ))}
      {full ? (
        <p className="foot-note">You have added the most files this question takes. Remove one to add another.</p>
      ) : (
        <>
          <input
            id={id}
            type="file"
            className="input"
            name={fileInputName(field.key)}
            accept={uploadAccept(limits.types)}
            multiple={limits.multiple}
            required={field.isRequired && uploads.length === 0}
            {...aria}
          />
          <p className="foot-note">{publicFileHelperText(limits)}</p>
          <Button type="submit" name="fieldKey" value={field.key} formAction={uploadUrl} formNoValidate size="sm" icon="upload">
            {limits.multiple ? "Upload these files" : "Upload this file"}
          </Button>
        </>
      )}
    </div>
  );
}
