"use client";

import type { KeyboardEvent } from "react";
import { TextInput } from "@/components/ui";

export interface EnvelopeTitleFieldProps {
  /** The title as typed; the wizard keeps it, so nothing typed is lost when the draft appears. */
  title: string;
  /** A draft exists, so leaving the box saves; before that the typed text goes with the first add. */
  saved: boolean;
  onChange: (value: string) => void;
  onSave: (title: string) => void;
}

// The envelope title. On a saved draft it saves on blur or Enter (the wizard shows any error at the top).
export function EnvelopeTitleField({ title, saved, onChange, onSave }: EnvelopeTitleFieldProps) {
  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    if (saved) onSave(title);
  }

  return (
    <TextInput
      aria-label="Envelope title"
      // A long title is cut by the narrow column; hovering shows all of it.
      title={title || undefined}
      placeholder={saved ? "Give the envelope a title" : "Leave empty to name it from the first document"}
      value={title}
      maxLength={200}
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => {
        if (saved) onSave(title);
      }}
      onKeyDown={onKeyDown}
    />
  );
}
