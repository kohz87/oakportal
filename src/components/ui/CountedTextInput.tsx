"use client";

import { useId, useState, type InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { useFieldLabelId } from "./use-field-label-id";

export type CountedTextInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "maxLength"> & {
  // The most characters allowed. The box stops there, and the counter shows how many are used.
  limit: number;
};

// A text box with a "12 / 200" counter underneath, tied to the box with aria-describedby (it is not announced on every key). It works as an uncontrolled box (defaultValue) or a controlled one (value).
export function CountedTextInput({ limit, className, onChange, ...rest }: CountedTextInputProps) {
  const counterId = useId();
  // Inside a Field the box is named by the label text alone, so the counter is not read as part of the name.
  const labelId = useFieldLabelId();
  const [typed, setTyped] = useState(String(rest.defaultValue ?? ""));
  const used = rest.value === undefined ? typed.length : String(rest.value).length;
  return (
    <>
      <input
        className={cx("input", className)}
        maxLength={limit}
        aria-labelledby={labelId}
        aria-describedby={counterId}
        onChange={(event) => {
          setTyped(event.target.value);
          onChange?.(event);
        }}
        {...rest}
      />
      <span id={counterId} className={cx("char-count", used >= limit && "at-limit")}>
        {used} / {limit}
      </span>
    </>
  );
}
