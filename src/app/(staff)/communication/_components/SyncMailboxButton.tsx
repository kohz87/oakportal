"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { syncMailboxAction } from "../actions/sync-mailbox-action";

// Sync now: reads the shared mailbox and refreshes the page with the result. It is switched off, with the reason, when the mailbox is not set up.
export function SyncMailboxButton({ reason }: { reason?: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const run = () =>
    start(async () => {
      const result = await syncMailboxAction();
      setNote(result.ok ? { ok: true, text: result.message } : { ok: false, text: result.error });
      router.refresh();
    });
  return (
    <>
      <Button icon="link" disabled={pending} reason={reason} onClick={run}>
        {pending ? "Syncing" : "Sync now"}
      </Button>
      {note ? (
        <span role={note.ok ? "status" : "alert"} className="notice">
          {note.text}
        </span>
      ) : null}
    </>
  );
}
