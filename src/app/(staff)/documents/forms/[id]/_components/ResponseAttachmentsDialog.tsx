"use client";

import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";

// The files of one response, each a plain download link to the staff download route (works with script off; the dialog is only the frame).
export function ResponseAttachmentsDialog({
  formId,
  submissionId,
  title,
  files,
  open,
  onClose,
}: {
  formId: string;
  submissionId: string;
  title: string;
  files: { uploadId: string; name: string; sizeText: string }[];
  open: boolean;
  onClose: () => void;
}) {
  const base = "/documents/forms/" + encodeURIComponent(formId) + "/responses/" + encodeURIComponent(submissionId) + "/files/";
  return (
    <Dialog open={open} onClose={onClose} label={"Files for " + title}>
      <h2>Files</h2>
      {files.length === 0 ? (
        <p className="mut">No files on this response.</p>
      ) : (
        <div className="list">
          {files.map((file) => (
            <div key={file.uploadId} className="attachment-row">
              <a href={base + encodeURIComponent(file.uploadId)} download>
                {file.name}
              </a>{" "}
              <span className="mut">{file.sizeText}</span>
            </div>
          ))}
        </div>
      )}
      <div className="acts">
        <Button onClick={onClose}>Close</Button>
      </div>
    </Dialog>
  );
}
