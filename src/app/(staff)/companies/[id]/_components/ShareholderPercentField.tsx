"use client";

import { useState } from "react";
import { Field, FieldWarning, TextInput } from "@/components/ui";
import { shareholdingTotalMessage } from "@/lib/companies/shareholding-total-message";
import { FieldErrorText } from "./FieldErrorText";

export interface ShareholderPercentFieldProps {
  // What the company's other current shareholders already hold, as a percentage.
  otherHeld: string;
  errors?: string[];
}

// The percentage box. It warns as you type when the holding would take the company's total past 100 %.
export function ShareholderPercentField({ otherHeld, errors }: ShareholderPercentFieldProps) {
  const [typed, setTyped] = useState("");
  return (
    <Field label="Percentage held">
      <TextInput
        name="percentageHeld"
        inputMode="decimal"
        placeholder="For example 25.50"
        onChange={(event) => setTyped(event.target.value)}
      />
      <FieldWarning>{shareholdingTotalMessage(otherHeld, typed)}</FieldWarning>
      <FieldErrorText name="percentageHeld" errors={errors} />
    </Field>
  );
}
