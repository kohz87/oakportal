"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog } from "@/components/ui";
import type { SpecimenKind } from "@/server/profile/schemas";
import { removeSpecimenAction } from "../actions/remove-specimen-action";

// Removes the saved image of one kind, after asking: the saved image cannot be brought back. A refusal or failure shows in the dialog.
export function RemoveSpecimenButton({ kind, label }: { kind: SpecimenKind; label: string }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function remove() {
    const formData = new FormData();
    formData.set("kind", kind);
    start(async () => {
      try {
        const result = await removeSpecimenAction(formData);
        if (result.ok) {
          setError(null);
          setOpen(false);
        } else {
          setError(result.error);
        }
      } catch {
        setError("The " + label + " could not be removed. Try again.");
      }
    });
  }

  return (
    <>
      <Button
        variant="danger"
        size="sm"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        Remove
      </Button>
      <ConfirmDialog
        open={open}
        title={"Remove your saved " + label + "?"}
        confirmLabel={"Remove " + label}
        danger
        pending={pending}
        error={error}
        onConfirm={remove}
        onCancel={() => setOpen(false)}
      >
        <p className="foot-note">
          Signature fields will no longer be offered this {label}. You can save a new one at any time.
        </p>
      </ConfirmDialog>
    </>
  );
}
