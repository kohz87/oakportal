"use client";

import { useState, useTransition, type ChangeEvent, type DragEvent } from "react";
import { Icon } from "@/components/ui";
import { uploadVaultFileAction } from "../../actions/upload-vault-file-action";

export interface DocumentDropZoneProps {
  companyId: string;
}

// Drop files here, or click to pick them. Each file goes to the company vault as its own upload.
export function DocumentDropZone({ companyId }: DocumentDropZoneProps) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function uploadAll(files: FileList | null) {
    if (!files || files.length === 0) return;
    const list = Array.from(files);
    setMessage(null);
    start(async () => {
      let added = 0;
      let problem: string | null = null;
      for (const file of list) {
        const form = new FormData();
        form.set("companyId", companyId);
        form.set("file", file);
        const result = await uploadVaultFileAction(null, form);
        if (result.ok) added++;
        else problem = result.error;
      }
      setMessage(problem ?? (added === 1 ? "1 file added to the vault." : added + " files added to the vault."));
    });
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    uploadAll(event.dataTransfer.files);
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    uploadAll(event.target.files);
    event.target.value = "";
  }

  return (
    <div>
      <label
        className="drop"
        style={{ flexDirection: "row", justifyContent: "center", padding: 16, gap: 10 }}
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <Icon name="upload" size={20} />
        <span>
          <b>Drop files here to add them to this client’s vault</b>
          <br />
          <span style={{ fontSize: 13, color: "var(--muted)" }}>
            PDF, PNG, JPEG, DOCX or XLSX. They are filed under this client.
          </span>
        </span>
        <input
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
          disabled={pending}
          onChange={onPick}
          style={{ position: "absolute", width: 1, height: 1, opacity: 0 }}
        />
      </label>
      {pending ? <p className="foot-note" role="status">Adding files…</p> : null}
      {!pending && message ? <p className="foot-note" role="status">{message}</p> : null}
    </div>
  );
}
