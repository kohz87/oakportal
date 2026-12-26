"use client";

import { useState, useTransition } from "react";
import { Button, Dialog } from "@/components/ui";
import type { ActionResult } from "../../../_shared/action-result";
import { purgeAllAction } from "../actions/purge-all-action";

export interface PurgeAllButtonProps {
  /** True when the bin has nothing in it. */
  empty: boolean;
  /** True when a Word template that its Oakportal version replaced is among them. */
  replacedWord?: boolean;
}

type PurgeResult = ActionResult<{ purged: number; skipped: number }>;

// The red "Purge all" button of the page head. A confirm dialog comes first; the purge itself is the recycle-bin service,
// which checks the permission and writes the audit entries.
export function PurgeAllButton({ empty, replacedWord = false }: PurgeAllButtonProps) {
  const [open, setOpen] = useState(false);
  const [result, setResult] = useState<PurgeResult | null>(null);
  const [pending, start] = useTransition();
  const purge = () =>
    start(async () => {
      setResult(await purgeAllAction());
    });
  const close = () => {
    setOpen(false);
    setResult(null);
  };
  return (
    <>
      <Button variant="danger" disabled={empty} onClick={() => setOpen(true)}>Purge all</Button>
      <Dialog open={open} onClose={close} label="Purge the recycle bin">
        <h2>Delete everything in the recycle bin?</h2>
        {result?.ok ? (
          <p className="mut" role="status">
            Deleted {result.purged} {result.purged === 1 ? "record" : "records"} for good
            {result.skipped > 0 ? ". " + result.skipped + " could not be removed because other records still use them" : ""}.
          </p>
        ) : (
          <p className="mut">
            Generated documents, templates, sections and forms are deleted for good and cannot be restored. Companies, contacts
            and vault documents stay in the bin.
            {replacedWord ? " The Word templates that were replaced by their Oakportal version go too: after this there is no way back to them." : null}
          </p>
        )}
        {result && !result.ok ? <p className="form-error" role="alert">{result.error}</p> : null}
        <div className="acts">
          <Button onClick={close}>{result?.ok ? "Close" : "Keep"}</Button>
          {result?.ok ? null : <Button variant="danger" disabled={pending} onClick={purge}>Delete permanently</Button>}
        </div>
      </Dialog>
    </>
  );
}
