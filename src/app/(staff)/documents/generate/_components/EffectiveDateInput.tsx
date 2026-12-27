"use client";

import { useState } from "react";
import { DateInput } from "@/components/ui/DateInput";
import { TextInput } from "@/components/ui/TextInput";
import { isSigningWords, SIGNING_WORDS } from "@/lib/templates/agreement/is-signing-words";

export interface EffectiveDateInputProps {
  name: string;
  value: string;
  invalid?: true;
  describedBy?: string;
  onChange: (value: string) => void;
}

// When an agreement takes effect: a day, or the words "the date of signing", which print as they stand here.
export function EffectiveDateInput({ name, value, invalid, describedBy, onChange }: EffectiveDateInputProps) {
  const inWords = isSigningWords(value);
  // The day that stood here before the words, to go back to.
  const [day, setDay] = useState("");
  const swap = () => {
    if (!inWords) setDay(value);
    onChange(inWords ? day : SIGNING_WORDS);
  };
  return (
    <>
      {inWords ? (
        <TextInput name={name} value={value} readOnly aria-invalid={invalid} aria-describedby={describedBy} />
      ) : (
        <DateInput name={name} value={value} aria-invalid={invalid} aria-describedby={describedBy} onChange={(event) => onChange(event.target.value)} />
      )}
      <span className="foot-note">
        <button type="button" className="live-link" onClick={swap}>
          {inWords ? "Choose a date instead" : "Print “" + SIGNING_WORDS + "” instead"}
        </button>
      </span>
    </>
  );
}
