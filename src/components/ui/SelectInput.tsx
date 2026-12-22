import type { SelectHTMLAttributes } from "react";
import { cx } from "./cx";
import { groupSelectOptions } from "./group-select-options";

// Options with the same group, listed together, are shown under that heading.
export type SelectOption = string | { value: string; label: string; disabled?: boolean; group?: string };

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly SelectOption[];
}

export function SelectInput({ options, className, ...rest }: SelectInputProps) {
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
    <select className={cx("input", className)} {...rest}>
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
