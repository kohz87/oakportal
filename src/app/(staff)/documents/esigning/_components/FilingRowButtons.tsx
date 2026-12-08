"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, TextInput } from "@/components/ui";
import { resolveFilingAction } from "../actions/resolve-filing-action";
import { retryFilingAction } from "../actions/retry-filing-action";

export interface FilingRowButtonsProps {
  filingId: string;
  /** Whether Close can be used: only for a filing that needs a person or was given up. */
  canClose: boolean;
}

// Retry and "Mark as done" for one filing in the SharePoint filing list. Close asks what was done (it goes in the audit entry).
export function FilingRowButtons({ filingId, canClose }: FilingRowButtonsProps) {
  const [message, setMessage] = useState<string | null>(null);
  const [closing, setClosing] = useState(false);
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const run = (task: () => Promise<{ ok: boolean; error?: string }>, done?: () => void) =>
    start(async () => {
      setMessage(null);
      const result = await task();
      if (result.ok) done?.();
      else setMessage(result.error ?? "Could not do that.");
    });
  return (
    <div className="acts">
      <Button size="sm" disabled={pending} onClick={() => run(() => retryFilingAction(filingId))}>
        Retry
      </Button>
      {canClose ? (
        <Button size="sm" disabled={pending} onClick={() => setClosing(true)}>
          Mark as done
        </Button>
      ) : null}
      {message ? <span className="form-error">{message}</span> : null}
      <ConfirmDialog
        open={closing}
        title="Mark this filing as done"
        confirmLabel="Mark as done"
        pending={pending}
        confirmDisabled={note.trim().length < 3}
        onCancel={() => setClosing(false)}
        onConfirm={() => run(() => resolveFilingAction(filingId, note), () => { setClosing(false); setNote(""); })}
      >
        <p>Nothing is uploaded. Say what was done, for example “Filed by hand in the client folder”.</p>
        <TextInput aria-label="What was done" value={note} maxLength={500} onChange={(event) => setNote(event.target.value)} />
      </ConfirmDialog>
    </div>
  );
}
