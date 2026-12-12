"use client";

export interface UploadDropZoneProps {
  busy: boolean;
  onUpload: (files: File[]) => void;
}

// Choose or drop PDFs. Every file is passed on, so each one that cannot be added gets its own reason; the server checks the real type.
export function UploadDropZone({ busy, onUpload }: UploadDropZoneProps) {
  return (
    <label
      className="drop"
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const files = Array.from(event.dataTransfer.files);
        if (files.length > 0 && !busy) onUpload(files);
      }}
    >
      <b>{busy ? "Adding the files" : "Drop PDFs here, or choose files"}</b>
      <span className="esg-muted-small">
        Up to 25 MB each. Only PDF files can be signed; convert Word or Excel files to PDF first
      </span>
      <span className="esg-muted-small">
        Uploaded files are kept in Oakportal&apos;s own storage, not in the vault or SharePoint. The signed copy goes into the vault once everyone
        has signed. Removing a file from the draft deletes it. A discarded draft cannot be opened again, and its files are not deleted.
      </span>
      <input
        type="file"
        accept=".pdf,application/pdf"
        multiple
        disabled={busy}
        className="esg-sr-only"
        onChange={(event) => {
          // Copied before the reset, which empties the chooser's list.
          const files = Array.from(event.currentTarget.files ?? []);
          event.currentTarget.value = "";
          if (files.length > 0) onUpload(files);
        }}
      />
    </label>
  );
}
