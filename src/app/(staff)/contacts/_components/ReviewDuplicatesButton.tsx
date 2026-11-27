"use client";

import Link from "next/link";
import { useCallback, useState, type ReactNode } from "react";
import { Button, Dialog } from "@/components/ui";

export interface ReviewDuplicatesButtonProps {
  count: number;
  /** The server-rendered pair rows. */
  children: ReactNode;
}

// The "Review duplicates" button on the contacts page: opens the possible duplicate pairs in a dialog. The full page stays at /contacts/duplicates.
export function ReviewDuplicatesButton({ count, children }: ReviewDuplicatesButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button onClick={() => setOpen(true)}>{"Review duplicates" + (count > 0 ? " · " + count : "")}</Button>
      <Dialog open={open} onClose={close} label="Review duplicates">
        <h2>Review duplicates</h2>
        <p className="foot-note">{count === 1 ? "1 possible duplicate" : count + " possible duplicates"}</p>
        {count === 0 ? (
          <p className="foot-note">No open duplicates. Pairs you ruled out come back here when either record changes.</p>
        ) : (
          <div className="list">{children}</div>
        )}
        <div className="contact-inline co-end">
          <Link href="/contacts/duplicates">Open as a page</Link>
          <Button onClick={close}>Close</Button>
        </div>
      </Dialog>
    </>
  );
}
