"use client";

import { useState } from "react";
import { farFutureDateMessage } from "@/lib/validation/far-future-date-message";
import { DateInput, type DateInputProps } from "./DateInput";
import { FieldWarning } from "./FieldWarning";

export type WarnedDateInputProps = DateInputProps;

// A date box that shows a warning under it when the date is more than 5 years away. The date can still be saved.
export function WarnedDateInput({ onChange, ...rest }: WarnedDateInputProps) {
  const [typed, setTyped] = useState(rest.value ?? rest.defaultValue ?? "");
  return (
    <>
      <DateInput
        {...rest}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange?.(event);
        }}
      />
      <FieldWarning>{farFutureDateMessage(rest.value ?? typed)}</FieldWarning>
    </>
  );
}
