"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button, Dialog, useToast } from "@/components/ui";
import { mergeContactsAction } from "../../actions/merge-contacts-action";

export interface MergePairButtonProps {
  masterContactId: string;
  masterName: string;
  sourceContactId: string;
  sourceName: string;
  matchingReasons: readonly string[];
  /** Why the master record stays, shown in the confirm dialog. */
  keepReason: string;
}

// Merge asks for confirmation first and names the record that stays. The idempotency key is made when the dialog
// opens, so a double submit merges once. On success the list is refreshed.
export function MergePairButton({ masterContactId, masterName, sourceContactId, sourceName, matchingReasons, keepReason }: MergePairButtonProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const keyRef = useRef("");

  function openDialog() {
    keyRef.current = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);
    setError(null);
    setOpen(true);
  }

  function confirmMerge() {
    startTransition(async () => {
      const result = await mergeContactsAction({
        masterContactId,
        sourceContactIds: [sourceContactId],
        idempotencyKey: keyRef.current,
        matchingReasons: [...matchingReasons],
      });
      if (result.ok) {
        setOpen(false);
        toast("Merged. The audit log records both records");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <Button size="sm" variant="primary" onClick={openDialog}>
        Merge
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Merge contacts">
        <h2>Merge {sourceName} into {masterName}?</h2>
        <p className="contact-hint">
          <b>{masterName} stays.</b> {keepReason}
        </p>
        <p className="contact-hint">
          Company links and contact details move to {masterName}. {sourceName} is archived. The audit log keeps both records.
        </p>
        {error ? (
          <p className="contact-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="acts contact-actions-end">
          <Button onClick={() => setOpen(false)} disabled={pending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={confirmMerge} disabled={pending}>
            Merge contacts
          </Button>
        </div>
      </Dialog>
    </>
  );
}
