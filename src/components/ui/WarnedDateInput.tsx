"use client";

import { useState } from "react";
import { farFutureDateMessage } from "@/lib/validation/far-future-date-message";
import { futureDateMessage } from "@/lib/validation/future-date-message";
import { DateInput, type DateInputProps } from "./DateInput";
import { FieldWarning } from "./FieldWarning";

export type WarnedDateInputProps = DateInputProps & {
  /** The date belongs in the past (a date of incorporation): warn about any day after today, not only one over 5 years away, and offer no Today button. */
  inPast?: boolean;
};

// A date box that shows a warning under it when the date is more than 5 years away (or, with inPast, any day after today).
// The date can still be saved.
export function WarnedDateInput({ onChange, inPast = false, ...rest }: WarnedDateInputProps) {
  const [typed, setTyped] = useState(rest.value ?? rest.defaultValue ?? "");
  const day = rest.value ?? typed;
  return (
    <>
      <DateInput
        todayShortcut={!inPast}
        {...rest}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange?.(event);
        }}
      />
      <FieldWarning>{inPast ? futureDateMessage(day) : farFutureDateMessage(day)}</FieldWarning>
    </>
  );
}
