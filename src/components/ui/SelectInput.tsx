"use client";

import { useLayoutEffect, useRef, type SelectHTMLAttributes } from "react";
import { cx } from "./cx";
import { groupSelectOptions } from "./group-select-options";
import { moveDefaultOption } from "./move-default-option";

// Options with the same group, listed together, are shown under that heading.
export type SelectOption = string | { value: string; label: string; disabled?: boolean; group?: string };

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly SelectOption[];
}

// After a save it shows the saved choice: the form is reset then, and a select goes back to the option it was first drawn with (moveDefaultOption).
export function SelectInput({ options, className, ...rest }: SelectInputProps) {
  const ref = useRef<HTMLSelectElement>(null);
  const stored = rest.value ?? rest.defaultValue;
  useLayoutEffect(() => {
    if (ref.current && stored !== undefined && !rest.multiple) moveDefaultOption(ref.current, String(stored));
  }, [stored, options, rest.multiple]);
  const renderOption = (option: SelectOption) => {
    const value = typeof option === "string" ? option : option.value;
    const label = typeof option === "string" ? option : option.label;
    const disabled = typeof option === "string" ? false : option.disabled === true;
    return (
      <option key={value} value={value} disabled={disabled}>
        {label}
      </option>
    );
  };
  return (
    <select ref={ref} className={cx("input", className)} {...rest}>
      {groupSelectOptions(options).map((part) =>
        part.group === null ? (
          part.options.map(renderOption)
        ) : (
          <optgroup key={part.group} label={part.group}>
            {part.options.map(renderOption)}
          </optgroup>
        ),
      )}
    </select>
  );
}
