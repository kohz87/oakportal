import { Card, EmptyState } from "@/components/ui";
import { attachmentNames } from "@/server/forms/attachment-names";
import { formatBytes } from "../../../../_lib/format-bytes";

export interface ResponseAttachmentsCardProps {
  formId: string;
  submissionId: string;
  files: { uploadId: string; fieldKey: string | null; fileName: string; sizeBytes: number; mimeType: string }[];
  /** The question a file answers, by its key, so each file can be named after it. */
  labelOf: (fieldKey: string | null) => string | null;
}

// The files sent with the response. Each row is a plain download link (no prefetch) served by the files route.
export function ResponseAttachmentsCard({ formId, submissionId, files, labelOf }: ResponseAttachmentsCardProps) {
  const names = attachmentNames(files, labelOf);
  return (
    <Card title="Attachments">
      {files.length === 0 ? (
        <EmptyState title="No files" description="None were sent with this response." />
      ) : (
        <div className="list">
          {files.map((file) => (
            <a
              key={file.uploadId}
              className="li"
              href={"/documents/forms/" + formId + "/responses/" + submissionId + "/files/" + file.uploadId}
              download
            >
              <span className="a">
                <b>{names.get(file.uploadId) ?? file.fileName}</b>
                <span>{formatBytes(file.sizeBytes) + " · " + file.mimeType}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}
