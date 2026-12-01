"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, ConfirmDialog, Dialog, MoreMenu } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { LockedDownloadForm } from "./lock/LockedDownloadForm";
import { RestoreBackupDialog } from "./RestoreBackupDialog";
import { deleteBackupAction } from "../actions/delete-backup-action";

export interface BackupRowActionsProps {
  backupId: string;
  name: string;
  completed: boolean;
  locked?: boolean;
}

// One Restore button per completed row (as in the mockup); Download and Delete sit in the row's More menu. A locked
// backup asks for its password first: Download opens a small dialog that posts to the download-locked route.
export function BackupRowActions({ backupId, name, completed, locked = false }: BackupRowActionsProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<"restore" | "download" | "delete" | null>(null);
  const close = () => setDialog(null);
  const remove = () => {
    start(async () => {
      const result = await deleteBackupAction(backupId);
      setError(result.ok ? null : result.error ?? "The backup could not be deleted.");
      setDialog(null);
      router.refresh();
    });
  };
  return (
    <span className="acts row-acts">
      {completed ? <Button size="sm" onClick={() => setDialog("restore")}>Restore</Button> : null}
      <MoreMenu label={"More actions for " + name}>
        {(closeMenu) => (
          <>
            {completed && locked ? (
              <button type="button" onClick={() => { closeMenu(); setDialog("download"); }}>Download</button>
            ) : null}
            {completed && !locked ? (
              <a className={buttonClasses({ variant: "ghost" })} href={"/setup/backup/" + backupId + "/download"}>Download</a>
            ) : null}
            <button type="button" disabled={pending} onClick={() => { closeMenu(); setDialog("delete"); }}>Delete</button>
          </>
        )}
      </MoreMenu>
      {error ? <span role="alert" className="notice">{error}</span> : null}
      <RestoreBackupDialog open={dialog === "restore"} onClose={close} backupId={backupId} name={name} locked={locked} />
      <ConfirmDialog open={dialog === "delete"} title="Delete this backup?" confirmLabel="Delete backup" danger pending={pending} onConfirm={remove} onCancel={close}>
        <p>Its file is removed and it cannot be restored later.</p>
      </ConfirmDialog>
      <Dialog open={dialog === "download"} onClose={close} label={"Download " + name}>
        <h2>Download {name}</h2>
        <LockedDownloadForm backupId={backupId} />
      </Dialog>
    </span>
  );
}
