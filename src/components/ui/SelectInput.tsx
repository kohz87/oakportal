import type { SelectHTMLAttributes } from "react";
import { cx } from "./cx";

export type SelectOption = string | { value: string; label: string; disabled?: boolean };

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: readonly SelectOption[];
}

export function SelectInput({ options, className, ...rest }: SelectInputProps) {
  return (
    <select className={cx("input", className)} {...rest}>
      {options.map((option) => {
        const value = typeof option === "string" ? option : option.value;
        const label = typeof option === "string" ? option : option.label;
        const disabled = typeof option === "string" ? false : option.disabled === true;
        return (
          <option key={value} value={value} disabled={disabled}>
            {label}
          </option>
        );
      })}
    </select>
  );
}
