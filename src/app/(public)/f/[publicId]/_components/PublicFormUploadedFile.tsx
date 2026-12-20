import { Button } from "@/components/ui";
import { formatBytes } from "@/lib/backup/format-bytes";
import type { DraftUpload } from "@/server/forms/public/load-draft-uploads";

export interface PublicFormUploadedFileProps {
  upload: DraftUpload & { sizeBytes: number };
  removeUrl: string;
  formKey: string;
}

// One file kept on the draft: its name and size, and a Remove button that posts to the remove-file route (it works with script off).
export function PublicFormUploadedFile({ upload, removeUrl, formKey }: PublicFormUploadedFileProps) {
  return (
    <div className="li" id={formKey + "-" + upload.uploadId}>
      <span className="a">
        <b>{upload.name}</b>
        <span>{formatBytes(upload.sizeBytes)}</span>
      </span>
      <Button
        type="submit"
        name="removeUpload"
        value={upload.uploadId}
        formAction={removeUrl}
        formNoValidate
        variant="ghost"
        size="sm"
        aria-label={"Remove " + upload.name}
      >
        Remove
      </Button>
    </div>
  );
}
