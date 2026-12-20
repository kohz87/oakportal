import { Card, EmptyState } from "@/components/ui";
import { attachmentNames } from "@/server/forms/attachment-names";
import { formatBytes } from "../../../../_lib/format-bytes";
import { DeleteAttachmentButton } from "./DeleteAttachmentButton";

export interface ResponseAttachmentsCardProps {
  formId: string;
  submissionId: string;
  files: { uploadId: string; fieldKey: string | null; fileName: string; sizeBytes: number; mimeType: string }[];
  /** The question a file answers, by its key, so each file can be named after it. */
  labelOf: (fieldKey: string | null) => string | null;
  /** Whether the person may remove a file (forms delete). */
  canDelete?: boolean;
}

// The files sent with the response. Each row is a plain download link (no prefetch) served by the files route.
export function ResponseAttachmentsCard({ formId, submissionId, files, labelOf, canDelete = false }: ResponseAttachmentsCardProps) {
  const names = attachmentNames(files, labelOf);
  return (
    <Card title="Attachments">
      {files.length === 0 ? (
        <EmptyState title="No files" description="None were sent with this response." />
      ) : (
        <div className="list">
          {files.map((file) => {
            const name = names.get(file.uploadId) ?? file.fileName;
            return (
              <div key={file.uploadId} className="li attachment-row">
                <a className="a" href={"/documents/forms/" + formId + "/responses/" + submissionId + "/files/" + file.uploadId} download>
                  <b>{name}</b>
                  <span>{formatBytes(file.sizeBytes) + " · " + file.mimeType}</span>
                </a>
                {canDelete ? <DeleteAttachmentButton formId={formId} submissionId={submissionId} uploadId={file.uploadId} name={file.fileName} /> : null}
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}
