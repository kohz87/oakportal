import { Card, EmptyState, ListRow } from "@/components/ui";
import { attachmentNames } from "@/server/forms/attachment-names";
import type { DraftUploadRow } from "@/server/forms/list-draft-uploads";
import { formatBytes } from "../../../../_lib/format-bytes";

export interface DraftFilesCardProps {
  formId: string;
  draftId: string;
  files: DraftUploadRow[];
  /** The question a file answers, by its key, so each file can be named after it. */
  labelOf: (key: string | null) => string | null;
}

// The files a saved draft holds. Each row is a plain download link (no prefetch) served by the draft files route.
export function DraftFilesCard({ formId, draftId, files, labelOf }: DraftFilesCardProps) {
  const names = attachmentNames(files, labelOf);
  return (
    <Card title="Files">
      {files.length === 0 ? (
        <EmptyState title="No files" description="None were added to this draft yet." />
      ) : (
        <div className="list">
          {files.map((file) => (
            <ListRow
              key={file.uploadId}
              title={names.get(file.uploadId) ?? file.fileName}
              subtitle={formatBytes(file.sizeBytes) + " · " + file.mimeType}
              href={"/documents/forms/" + formId + "/drafts/" + draftId + "/files/" + file.uploadId}
              prefetch={false}
            />
          ))}
        </div>
      )}
    </Card>
  );
}
