"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { buttonClasses } from "@/components/ui/buttonClasses";
import { LockedDownloadForm } from "./lock/LockedDownloadForm";
import { deleteBackupAction } from "../actions/delete-backup-action";

export interface BackupRowActionsProps {
  backupId: string;
  completed: boolean;
  locked?: boolean;
}

// Download (completed backups only) and Delete for one row of the backup list. A locked backup asks for its
// password first: the Download button opens a small form that posts to the download-locked route.
export function BackupRowActions({ backupId, completed, locked = false }: BackupRowActionsProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const remove = () => {
    if (!window.confirm("Delete this backup? Its file is removed and it cannot be restored later.")) return;
    start(async () => {
      const result = await deleteBackupAction(backupId);
      setError(result.ok ? null : result.error ?? "The backup could not be deleted.");
      router.refresh();
    });
  };
  return (
    <span className="acts">
      {completed && locked ? (
        <Button size="sm" onClick={() => setAsking(!asking)}>
          Download
        </Button>
      ) : null}
      {completed && !locked ? (
        <a className={buttonClasses({ size: "sm" })} href={"/setup/backup/" + backupId + "/download"}>
          Download
        </a>
      ) : null}
      <Button size="sm" variant="danger" disabled={pending} onClick={remove}>
        Delete
      </Button>
      {asking && locked ? <LockedDownloadForm backupId={backupId} /> : null}
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </span>
  );
}
