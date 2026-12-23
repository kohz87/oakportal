"use client";

import { useState } from "react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { Field } from "@/components/ui";
import { MOST_MARGIN_MM } from "@/lib/templates/margins/page-margins-schema";
import { readTypedMargin } from "@/components/editor/read-typed-margin";

export interface MarginBoxProps {
  label: string;
  value: number;
  onPick: (mm: number) => void;
  form: string;
}

// One page margin in millimetres, typed. Enter or leaving the box sets it, Escape does not; anything that is no margin puts the old one back and says so.
export function MarginBox({ label, value, onPick, form }: MarginBoxProps) {
  const [typed, setTyped] = useState<string | null>(null);
  const [refused, setRefused] = useState(false);
  const settle = () => {
    if (typed === null) return;
    const mm = readTypedMargin(typed);
    setTyped(null);
    setRefused(mm === null);
    if (mm !== null && mm !== value) onPick(mm);
  };
  return (
    <Field label={label}>
      <input
        className="input"
        type="text"
        name={"pageMargin" + label}
        inputMode="decimal"
        autoComplete="off"
        form={form}
        value={typed ?? String(value)}
        aria-invalid={refused ? true : undefined}
        onChange={(event) => {
          setTyped(event.target.value);
          setRefused(false);
        }}
        onFocus={(event) => event.target.select()}
        onBlur={settle}
        onKeyDown={(event) => {
          if (event.key === "Escape") setTyped(null);
          if (event.key !== "Enter") return;
          event.preventDefault();
          settle();
        }}
      />
      <FieldMessages name={"pageMargin" + label} messages={refused ? ["Type a number from 0 to " + MOST_MARGIN_MM + ". It is " + value + " mm again."] : undefined} />
    </Field>
  );
}
