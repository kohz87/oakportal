"use client";

import { useCallback, useState } from "react";
import { Button, Dialog, type SelectOption } from "@/components/ui";
import { OwnerForm } from "./OwnerForm";

export interface OwnerChangeButtonProps {
  companyId: string;
  ownerUserId: string | null;
  /** Unassigned plus every workspace member; the value is the user id, or empty for unassigned. */
  ownerOptions: readonly SelectOption[];
}

// Small "Change" button beside the owner name; the member picker opens in a dialog.
export function OwnerChangeButton({ companyId, ownerUserId, ownerOptions }: OwnerChangeButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <Button size="sm" className="co-change" onClick={() => setOpen(true)}>
        Change
      </Button>
      <Dialog open={open} onClose={close} label="Change owner">
        <h2>Change owner</h2>
        <OwnerForm companyId={companyId} ownerUserId={ownerUserId} ownerOptions={ownerOptions} onDone={close} />
      </Dialog>
    </>
  );
}
