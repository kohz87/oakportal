"use client";

import { useState, type InputHTMLAttributes } from "react";
import { farFutureDateMessage } from "@/lib/validation/far-future-date-message";
import { cx } from "./cx";
import { FieldWarning } from "./FieldWarning";

export type WarnedDateInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & { type?: "date" | "datetime-local" };

// A date box that shows a warning under it when the date is more than 5 years away. The date can still be saved.
export function WarnedDateInput({ type = "date", className, onChange, ...rest }: WarnedDateInputProps) {
  const [value, setValue] = useState(String(rest.value ?? rest.defaultValue ?? ""));
  return (
    <>
      <input
        className={cx("input", className)}
        type={type}
        {...rest}
        onChange={(event) => {
          setValue(event.target.value);
          onChange?.(event);
        }}
      />
      <FieldWarning>{farFutureDateMessage(rest.value === undefined ? value : String(rest.value))}</FieldWarning>
    </>
  );
}
