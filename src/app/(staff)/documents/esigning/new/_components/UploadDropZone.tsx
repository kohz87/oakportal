"use client";

import { droppedPdf } from "../../_lib/dropped-pdf";

export interface UploadDropZoneProps {
  busy: boolean;
  onUpload: (file: File) => void;
}

// Choose or drop a PDF. The server checks the real type; only PDF files can be signed.
export function UploadDropZone({ busy, onUpload }: UploadDropZoneProps) {
  return (
    <label
      className="drop"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const file = droppedPdf(event.dataTransfer.files);
        if (file && !busy) onUpload(file);
      }}
    >
      <b>{busy ? "Adding the file" : "Drop a PDF here, or choose a file"}</b>
      <span className="esg-muted-small">
        Up to 25 MB. Only PDF files can be signed; convert Word or Excel files to PDF first
      </span>
      <input
        type="file"
        accept=".pdf,application/pdf"
        disabled={busy}
        className="esg-sr-only"
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) onUpload(file);
        }}
      />
    </label>
  );
}
