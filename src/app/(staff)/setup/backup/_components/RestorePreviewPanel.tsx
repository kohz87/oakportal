"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui";
import type { RestorePreview } from "@/server/backups/restore-preview-types";
import { previewRestoreAction } from "../actions/preview-restore-action";
import { RestorePasswordField } from "./lock/RestorePasswordField";
import { RestorePreviewTable } from "./RestorePreviewTable";

export interface RestorePreviewPanelProps {
  backupId: string;
  locked: boolean;
  password: string;
  onPassword: (value: string) => void;
  preview: RestorePreview | null;
  onPreview: (preview: RestorePreview | null) => void;
  error: string | null;
  onError: (message: string | null) => void;
  disabled?: boolean;
}

// Shows what restoring one backup would change (the password first, for a locked backup). Nothing is changed. The dialog
// owns the password and the preview, because the restore button needs both.
export function RestorePreviewPanel({ backupId, locked, password, onPassword, preview, onPreview, error, onError, disabled }: RestorePreviewPanelProps) {
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const result = await previewRestoreAction(backupId, password);
      onPreview(result.ok && result.preview ? result.preview : null);
      onError(result.ok ? null : result.error ?? "The backup could not be read.");
    });
  return (
    <div className="stack form-gap">
      {locked ? <RestorePasswordField value={password} onChange={onPassword} /> : null}
      <div className="acts">
        <Button variant="primary" icon="eye" disabled={pending || disabled} onClick={run}>
          {pending ? "Reading the backup" : preview ? "Preview again" : "Preview restore"}
        </Button>
      </div>
      {error ? <p role="alert" className="form-error">{error}</p> : null}
      {preview ? <RestorePreviewTable preview={preview} /> : null}
    </div>
  );
}
