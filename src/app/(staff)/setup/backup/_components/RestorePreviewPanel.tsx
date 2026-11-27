"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import type { RestorePreview } from "@/server/backups/restore-preview-types";
import { previewRestoreAction } from "../actions/preview-restore-action";
import { RestorePasswordField } from "./lock/RestorePasswordField";
import { RestorePreviewTable } from "./RestorePreviewTable";

export interface RestorePreviewPanelProps {
  backupId: string;
  locked: boolean;
}

// Shows what restoring one backup would change (the password first, for a locked backup). Nothing is changed.
export function RestorePreviewPanel({ backupId, locked }: RestorePreviewPanelProps) {
  const [password, setPassword] = useState("");
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const run = () =>
    start(async () => {
      const result = await previewRestoreAction(backupId, password);
      setPassword("");
      setPreview(result.ok && result.preview ? result.preview : null);
      setError(result.ok ? null : result.error ?? "The backup could not be read.");
    });
  return (
    <div className="stack">
      {locked ? <RestorePasswordField value={password} onChange={setPassword} /> : null}
      <div className="acts">
        <Button variant="primary" icon="eye" disabled={pending} onClick={run}>
          {pending ? "Reading the backup" : "Preview restore"}
        </Button>
      </div>
      {error ? <p role="alert" className="notice">{error}</p> : null}
      {preview ? <RestorePreviewTable preview={preview} /> : null}
    </div>
  );
}
