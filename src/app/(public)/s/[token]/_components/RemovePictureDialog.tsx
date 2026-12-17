"use client";

import { ConfirmDialog } from "@/components/ui";
import type { SignatureKind } from "../_lib/signing-model";

// Asks before the signer's current signature or initials are removed altogether.
export function RemovePictureDialog({ kind, onConfirm, onCancel }: { kind: SignatureKind; onConfirm(): void; onCancel(): void }) {
  const initials = kind === "initials";
  return (
    <ConfirmDialog
      open
      title={initials ? "Remove your initials?" : "Remove your signature?"}
      confirmLabel={initials ? "Remove initials" : "Remove signature"}
      danger
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <p>
        {initials
          ? "They are cleared from every box you initialled, on all documents, and from your saved progress. Your signature is not changed."
          : "It is cleared from every box you signed, on all documents, and from your saved progress. Your initials are not changed."}
      </p>
    </ConfirmDialog>
  );
}
