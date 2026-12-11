"use client";

import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { Dialog, type SelectOption } from "@/components/ui";
import { AssignClientOwnerForm } from "./AssignClientOwnerForm";

export interface AssignClientOwnerDialogProps {
  clientServiceId: string;
  companyName: string;
  ownerUserId: string | null;
  ownerOptions: readonly SelectOption[];
  /** The list address without the service. */
  closeHref: string;
}

// The Assign client owner dialog on the Services list. Closing it (Cancel, the X, or a saved owner) returns to the same list.
export function AssignClientOwnerDialog({ clientServiceId, companyName, ownerUserId, ownerOptions, closeHref }: AssignClientOwnerDialogProps) {
  const router = useRouter();
  const close = useCallback(() => router.replace(closeHref, { scroll: false }), [router, closeHref]);
  return (
    <Dialog open onClose={close} label="Assign client owner">
      <h2>Assign client owner</h2>
      <AssignClientOwnerForm
        clientServiceId={clientServiceId}
        companyName={companyName}
        ownerUserId={ownerUserId}
        ownerOptions={ownerOptions}
        onDone={close}
      />
    </Dialog>
  );
}
