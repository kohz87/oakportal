import { Card, EmptyState } from "@/components/ui";
import { formatBytes } from "../../../../_lib/format-bytes";

export interface ResponseAttachmentsCardProps {
  formId: string;
  submissionId: string;
  files: { uploadId: string; fileName: string; sizeBytes: number; mimeType: string }[];
}

// The files sent with the response. Each row is a plain download link (no prefetch) served by the files route.
export function ResponseAttachmentsCard({ formId, submissionId, files }: ResponseAttachmentsCardProps) {
  return (
    <Card title="Attachments">
      {files.length === 0 ? (
        <EmptyState title="No files" description="No files were sent with this response." />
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
                <b>{file.fileName}</b>
                <span>{formatBytes(file.sizeBytes) + " · " + file.mimeType}</span>
              </span>
            </a>
          ))}
        </div>
      )}
    </Card>
  );
}
