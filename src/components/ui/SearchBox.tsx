import type { InputHTMLAttributes } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";

export interface SearchBoxProps extends InputHTMLAttributes<HTMLInputElement> {
  placeholder: string;
  className?: string;
}

export function SearchBox({ placeholder, className, ...rest }: SearchBoxProps) {
  return (
    <label className={cx("filter", className)}>
      <Icon name="search" size={16} />
      <span style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
        {placeholder}
      </span>
      <input placeholder={placeholder} {...rest} />
    </label>
  );
}
