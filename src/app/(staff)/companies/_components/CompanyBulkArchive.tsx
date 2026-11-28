"use client";

import { FormError } from "@/app/(staff)/_shared/FormError";
import { useActionState, useCallback, useEffect, useState } from "react";
import { Button, Dialog, useToast } from "@/components/ui";
import type { BulkCompanyResult } from "@/server/companies/run-bulk-companies";
import type { ActionState } from "../../_shared/action-result";
import { bulkDoneText } from "../_lib/bulk-done-text";
import { bulkArchiveAction } from "../actions/bulk-archive-action";

export interface CompanyBulkArchiveProps {
  ids: string[];
  onDone: () => void;
}

// Bulk bar: archive the ticked companies. A confirmation dialog comes first, because archiving hides them from every list.
export function CompanyBulkArchive({ ids, onDone }: CompanyBulkArchiveProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const [state, formAction, pending] = useActionState<ActionState<BulkCompanyResult>, FormData>(bulkArchiveAction, null);
  const { toast } = useToast();
  useEffect(() => {
    if (state?.ok) {
      toast(bulkDoneText("Archived", state));
      setOpen(false);
      onDone();
    }
  }, [state, toast, onDone]);
  const noun = ids.length === 1 ? "company" : "companies";
  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        Archive
      </Button>
      <Dialog open={open} onClose={close} label="Archive companies">
        <h2>{"Archive " + ids.length + " " + noun + "?"}</h2>
        <form action={formAction} className="co-form">
          {ids.map((id) => (
            <input key={id} type="hidden" name="ids" value={id} />
          ))}
          <p>They are hidden from the list and from pickers. Nothing is deleted, and each one can be restored later. Archiving also cancels their open document requests (the links stop working and no reminders go out) and pauses their active services. Restoring a company resumes the services the archive paused; cancelled document requests stay cancelled and must be sent again.</p>
          <FormError state={state} />
          <div className="acts end">
            <Button onClick={close}>Cancel</Button>
            <Button type="submit" variant="danger" disabled={pending}>
              Archive
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
