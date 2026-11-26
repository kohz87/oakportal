"use client";

import { useState, useTransition } from "react";
import { Button, EmptyState, Field, SelectInput } from "@/components/ui";
import type { RestorePreview } from "@/server/backups/restore-preview-types";
import { previewRestoreAction } from "../actions/preview-restore-action";
import { RestorePasswordField } from "./lock/RestorePasswordField";
import { RestorePreviewTable } from "./RestorePreviewTable";

export interface RestoreOption {
  value: string;
  label: string;
  locked?: boolean;
}

// Picks a completed backup and shows what restoring it would change. Full restore is not built yet.
export function RestorePreviewPanel({ options }: { options: readonly RestoreOption[] }) {
  const [backupId, setBackupId] = useState(options[0]?.value ?? "");
  const [password, setPassword] = useState("");
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (options.length === 0) {
    return <EmptyState title="No completed backups yet" description="Back up now, then preview a restore here." />;
  }
  const run = () =>
    start(async () => {
      const result = await previewRestoreAction(backupId, password);
      setPassword("");
      setPreview(result.ok && result.preview ? result.preview : null);
      setError(result.ok ? null : result.error ?? "The backup could not be read.");
    });
  return (
    <div className="stack">
      <Field label="Backup">
        <SelectInput name="backup" value={backupId} onChange={(event) => setBackupId(event.target.value)} options={options} />
      </Field>
      {options.find((option) => option.value === backupId)?.locked ? (
        <RestorePasswordField value={password} onChange={setPassword} />
      ) : null}
      <div className="acts">
        <Button variant="primary" icon="eye" disabled={pending || backupId === ""} onClick={run}>
          {pending ? "Reading the backup" : "Preview restore"}
        </Button>
      </div>
      <span className="foot-note">
        Full restore comes after launch. This preview only compares counts and changes nothing in the workspace.
      </span>
      {error ? <p role="alert" className="notice">{error}</p> : null}
      {preview ? <RestorePreviewTable preview={preview} /> : null}
    </div>
  );
}
