import { useId, type ReactNode } from "react";
import { FieldLabelProvider } from "./FieldLabelProvider";

export interface FieldProps {
  label: ReactNode;
  children: ReactNode;
}

export function Field({ label, children }: FieldProps) {
  const labelId = useId();
  return (
    <label className="field">
      <span id={labelId} style={{ display: "contents" }}>
        {label}
      </span>
      <FieldLabelProvider id={labelId}>{children}</FieldLabelProvider>
    </label>
  );
}
