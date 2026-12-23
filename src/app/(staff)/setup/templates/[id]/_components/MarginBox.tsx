"use client";

import { useState } from "react";
import { Field } from "@/components/ui";
import { readTypedMargin } from "@/components/editor/read-typed-margin";

export interface MarginBoxProps {
  label: string;
  value: number;
  onPick: (mm: number) => void;
  form: string;
}

// One page margin in millimetres, typed. Enter or leaving the box sets it, Escape does not; anything that is no margin puts the old one back.
export function MarginBox({ label, value, onPick, form }: MarginBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const settle = () => {
    const mm = typed === null ? null : readTypedMargin(typed);
    setTyped(null);
    if (mm !== null && mm !== value) onPick(mm);
  };
  return (
    <Field label={label}>
      <input
        className="input"
        type="text"
        inputMode="decimal"
        autoComplete="off"
        form={form}
        value={typed ?? String(value)}
        onChange={(event) => setTyped(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={settle}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTyped(null);
          if (event.key !== "Enter") return;
          event.preventDefault();
          settle();
        }}
      />
    </Field>
  );
}
