"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import { unlinkSharePointFolderAction } from "../../actions/unlink-sharepoint-folder-action";
import { verifySharePointFolderAction } from "../../actions/verify-sharepoint-folder-action";
import { LinkFolderButton } from "./LinkFolderButton";

// What can be done with a linked folder: check it is still there, choose another, or unlink it (the folder in SharePoint is left alone). While SharePoint
// is switched off only Unlink is offered, as the others need SharePoint.
export function FolderManageButtons({ companyId, ready }: { companyId: string; ready: boolean }) {
  const [message, setMessage] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, start] = useTransition();
  const run = (task: () => ReturnType<typeof verifySharePointFolderAction>, done?: () => void) =>
    start(async () => {
      setMessage(null);
      const result = await task();
      if (result.ok) done?.();
      else setMessage(result.error);
    });
  return (
    <>
      <div className="acts">
        {ready ? (
          <>
            <Button size="sm" disabled={pending} onClick={() => run(() => verifySharePointFolderAction(companyId))}>
              Check again
            </Button>
            <LinkFolderButton companyId={companyId} label="Change folder" />
          </>
        ) : null}
        <Button size="sm" disabled={pending} onClick={() => setConfirming(true)}>
          Unlink
        </Button>
      </div>
      {message ? (
        <p className="form-error" role="alert">
          {message}
        </p>
      ) : null}
      <ConfirmDialog
        open={confirming}
        title="Unlink the SharePoint folder"
        confirmLabel="Unlink"
        pending={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => run(() => unlinkSharePointFolderAction(companyId), () => setConfirming(false))}
      >
        <p>New signed copies then go to Ad hoc signing. The folder and its files in SharePoint are not touched.</p>
      </ConfirmDialog>
    </>
  );
}
