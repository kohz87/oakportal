"use client";

import { useState, type KeyboardEvent } from "react";
import { Field, TextInput } from "@/components/ui";

// The envelope title, editable while the envelope is a draft. It saves on blur or Enter; the wizard runs the save and shows any
// error at the top, so a message is not lost when the person moves to the next step.
export function EnvelopeTitleField({ title, onSave }: { title: string; onSave: (title: string) => void }) {
  const [value, setValue] = useState(title);

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    onSave(value);
  }

  return (
    <div className="stack">
      <Field label="Envelope title">
        <TextInput value={value} maxLength={200} onChange={(event) => setValue(event.target.value)} onBlur={() => onSave(value)} onKeyDown={onKeyDown} />
      </Field>
      <p className="foot-note">Signers see this title.</p>
    </div>
  );
}
