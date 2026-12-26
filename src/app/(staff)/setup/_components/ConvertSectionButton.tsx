"use client";

import { useState, useTransition } from "react";
import { Button, ConfirmDialog, useToast } from "@/components/ui";
import { convertWordSectionAction } from "../actions/convert-word-section-action";
import { WordChangesList } from "./WordChangesList";

export interface ConvertSectionButtonProps {
  section: { id: string; name: string; version: number };
  /** What will print otherwise than in Word. */
  changes: readonly string[];
  /** Which templates and services the new wording reaches. */
  reach: string;
  size?: "sm";
}

// Convert, for one section that is still a Word file: says what happens and how to undo it, then makes the new version.
export function ConvertSectionButton({ section, changes, reach, size }: ConvertSectionButtonProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const convert = () =>
    start(async () => {
      setError(null);
      const result = await convertWordSectionAction({ sectionId: section.id, seenVersion: section.version });
      if (!result.ok) return setError(result.error);
      setOpen(false);
      toast("Converted. The Word version is kept in the section's history.");
    });
  return (
    <>
      <Button variant={size ? "default" : "primary"} size={size} onClick={() => setOpen(true)}>
        Convert
      </Button>
      <ConfirmDialog open={open} title={"Convert “" + section.name + "”?"} confirmLabel={pending ? "Converting…" : "Convert"} pending={pending} error={error} onConfirm={convert} onCancel={() => { setOpen(false); setError(null); }}>
        <p>Its wording is read from the Word file and becomes version {section.version + 1}, which you can edit here. The Word version stays in the section&apos;s history: restore it to undo this.</p>
        <p>{reach} Documents already made don&apos;t change.</p>
        <WordChangesList changes={changes} />
      </ConfirmDialog>
    </>
  );
}
