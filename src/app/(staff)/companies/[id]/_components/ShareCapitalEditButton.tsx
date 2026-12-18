"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { ShareCapitalEditForm, type ShareCapitalEditFormProps } from "./ShareCapitalEditForm";

export type ShareCapitalEditButtonProps = Omit<ShareCapitalEditFormProps, "onDone"> & {
  /** "Edit" on a line's row, "Add capital" on a company without lines. */
  label?: string;
};

// A share capital line's "Edit" action (or the card's "Add capital"): opens a small dialog for that line's shares and amount.
export function ShareCapitalEditButton({ label = "Edit", ...form }: ShareCapitalEditButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = form.shareCapitalId ? "Edit share capital" : "Add share capital";
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} aria-label={form.shareCapitalId ? label + " " + form.lineName : label}>
        {label}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <ShareCapitalEditForm {...form} onDone={close} />
      </Dialog>
    </>
  );
}
