import { Card, EmptyState, ListRow } from "@/components/ui";
import { formatBytes } from "../../../../_lib/format-bytes";

export interface ResponseAttachmentsCardProps {
  files: { uploadId: string; fileName: string; sizeBytes: number; mimeType: string }[];
}

// The files sent with the response. Opening a file is not built yet, so the rows show name and size only.
export function ResponseAttachmentsCard({ files }: ResponseAttachmentsCardProps) {
  return (
    <Card title="Attachments">
      {files.length === 0 ? (
        <EmptyState title="No files" description="No files were sent with this response." />
      ) : (
        <div className="list">
          {files.map((file) => (
            <ListRow key={file.uploadId} title={file.fileName} subtitle={formatBytes(file.sizeBytes) + " · " + file.mimeType} />
          ))}
        </div>
      )}
    </Card>
  );
}
