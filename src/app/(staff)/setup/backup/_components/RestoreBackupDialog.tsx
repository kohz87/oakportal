"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import type { RestoreReport } from "@/lib/backup/restore/restore-types";
import { formatDateTime } from "@/lib/time/format-date-time";
import type { RestorePreview } from "@/server/backups/restore-preview-types";
import { lastRestoreAction } from "../actions/last-restore-action";
import { restoreBackupAction } from "../actions/restore-backup-action";
import type { LastRestore } from "@/server/backups/read-last-restore";
import { RestoreConfirmFields } from "./RestoreConfirmFields";
import { RestoreDoneSummary } from "./RestoreDoneSummary";
import { RestorePreviewPanel } from "./RestorePreviewPanel";

export interface RestoreBackupDialogProps {
  open: boolean;
  onClose: () => void;
  backupId: string;
  name: string;
  locked: boolean;
}

// The row's Restore dialog. Preview first (it compares counts and changes nothing), then type RESTORE and press Restore. A
// restore takes a safety backup of the current data, replaces this workspace's records and stored files with the backup's, and
// ends in a short summary. The password lives only in this dialog's memory and is cleared when the restore ends or the dialog closes.
export function RestoreBackupDialog({ open, onClose, backupId, name, locked }: RestoreBackupDialogProps) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [preview, setPreview] = useState<RestorePreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState("");
  const [report, setReport] = useState<RestoreReport | null>(null);
  const [lastRestore, setLastRestore] = useState<LastRestore | null>(null);
  const [pending, start] = useTransition();
  const relation = preview?.schemaMigration.relation;
  const restorable = relation === "same" || relation === "older";
  const canRestore = restorable && confirm === "RESTORE";
  const close = () => {
    if (pending) return;
    setPassword("");
    setPreview(null);
    setError(null);
    setConfirm("");
    setReport(null);
    setLastRestore(null);
    onClose();
  };
  const restore = () =>
    start(async () => {
      let result: Awaited<ReturnType<typeof restoreBackupAction>>;
      try {
        result = await restoreBackupAction(backupId, password, confirm);
      } catch {
        // The request itself failed (a proxy timeout, a dropped connection): the server may still be restoring, so say so.
        setPassword("");
        setConfirm("");
        setError("The restore may still be running; check back in a few minutes.");
        setLastRestore(await lastRestoreAction());
        return;
      }
      setPassword("");
      setConfirm("");
      if (result.ok && result.report) {
        setReport(result.report);
        setError(null);
        router.refresh();
      } else {
        setError(result.error ?? "The restore may still be running; check back in a few minutes.");
      }
    });
  return (
    <Dialog open={open} onClose={close} label="Restore this backup?">
      {report ? (
        <>
          <RestoreDoneSummary report={report} />
          <div className="acts">
            <Button variant="primary" onClick={close}>Close</Button>
          </div>
        </>
      ) : (
        <>
          <h2>Restore this backup?</h2>
          <p><b>{name}</b></p>
          <p className="mut">
            Restoring replaces every record and stored file of this workspace with the backup. Other workspaces and everyone&apos;s passwords
            are not touched. A safety backup of the current data is taken first.
          </p>
          <RestorePreviewPanel
            backupId={backupId}
            locked={locked}
            password={password}
            onPassword={setPassword}
            preview={preview}
            onPreview={setPreview}
            error={error}
            onError={setError}
            disabled={pending}
          />
          {lastRestore ? (
            <p role="status" className="mut">
              Last restore recorded: {lastRestore.summary} ({formatDateTime(new Date(lastRestore.at))}, by {lastRestore.by}). If it is not the one you started, the restore is still running.
            </p>
          ) : null}
          {relation === "older" ? (
            <p role="status" className="mut">
              This backup was made on an earlier version of Oakportal. It is upgraded while restoring: fields added since are given their defaults, fields
              removed since are dropped, and record types that did not exist then are cleared.
            </p>
          ) : null}
          {preview && !restorable ? (
            <p role="alert" className="form-error">{relation === "gap" ? preview.schemaMigration.message + "." : "This backup was made on a different version of Oakportal, so it cannot be restored here."}</p>
          ) : null}
          {pending ? (
            <p role="status" className="mut">Taking a safety backup, then replacing records and files. Keep this window open until it finishes.</p>
          ) : null}
          <RestoreConfirmFields value={confirm} onChange={setConfirm} canRestore={canRestore} pending={pending} onCancel={close} onRestore={restore} />
        </>
      )}
    </Dialog>
  );
}
