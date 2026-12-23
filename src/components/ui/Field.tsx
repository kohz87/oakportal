import { useId, type ReactNode } from "react";
import { cx } from "./cx";
import { FieldLabelProvider } from "./FieldLabelProvider";

export interface FieldProps {
  label: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Field({ label, children, className }: FieldProps) {
  const labelId = useId();
  return (
    <label className={cx("field", className)}>
      <span id={labelId} style={{ display: "contents" }}>
        {label}
      </span>
      <FieldLabelProvider id={labelId}>{children}</FieldLabelProvider>
    </label>
  );
}
