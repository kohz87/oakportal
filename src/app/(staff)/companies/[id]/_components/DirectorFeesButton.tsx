"use client";

import { useCallback, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import { DirectorFeesForm, type DirectorFeesFormProps } from "./DirectorFeesForm";

export type DirectorFeesButtonProps = Omit<DirectorFeesFormProps, "onDone"> & {
  /** The year in words, for the Edit button's name. */
  yearText: string;
};

// "Add fees" on the card, or "Edit" on a year's row: opens a small dialog for that year's total.
export function DirectorFeesButton({ yearText, ...form }: DirectorFeesButtonProps) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const title = form.feesId ? "Edit directors' fees" : "Add directors' fees";
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)} aria-label={form.feesId ? "Edit the directors' fees for " + yearText : undefined}>
        {form.feesId ? "Edit" : "Add fees"}
      </Button>
      <Dialog open={open} onClose={close} label={title}>
        <h2>{title}</h2>
        <DirectorFeesForm {...form} onDone={close} />
      </Dialog>
    </>
  );
}
