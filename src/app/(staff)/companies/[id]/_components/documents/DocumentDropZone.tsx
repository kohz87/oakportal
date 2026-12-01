"use client";

import { useState, useTransition, type ChangeEvent, type DragEvent, type ReactNode } from "react";
import { Icon } from "@/components/ui";
import { uploadVaultFileAction } from "../../actions/upload-vault-file-action";

export interface DocumentDropZoneProps {
  companyId: string;
  /** "Kopi Lane's vault": the vault the files go to, in the hint. */
  vaultName: ReactNode;
}

// Drop files here, or click to pick them. Each file goes to the company vault as its own upload.
export function DocumentDropZone({ companyId, vaultName }: DocumentDropZoneProps) {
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
        className="drop co-drop-inline"
        onDragOver={(event) => event.preventDefault()}
        onDrop={onDrop}
      >
        <Icon name="upload" size={20} />
        <span>
          <b>Drop files here to add them to {vaultName}</b>
          <br />
          <span className="foot-note">They are linked to this company and read by AI automatically</span>
        </span>
        <input
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.docx,.xlsx"
          disabled={pending}
          onChange={onPick}
          className="co-drop-input"
        />
      </label>
      {pending ? <p className="foot-note" role="status">Adding files…</p> : null}
      {!pending && message ? <p className="foot-note" role="status">{message}</p> : null}
    </div>
  );
}
