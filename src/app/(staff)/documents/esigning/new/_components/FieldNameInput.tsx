"use client";

import { useRef } from "react";
import { TextInput } from "@/components/ui";

export interface FieldNameInputProps {
  value: string;
  // The name the signer sees when the box is left blank.
  placeholder: string;
  onName: (label: string) => void;
  onCommit: () => void;
}

// The name of a placed field. It saves once, when the box is left or Enter is pressed, not on every keystroke.
export function FieldNameInput({ value, placeholder, onName, onCommit }: FieldNameInputProps) {
  const changed = useRef(false);
  const commit = () => {
    if (!changed.current) return;
    changed.current = false;
    onCommit();
  };
  return (
    <TextInput
      aria-label="Field name"
      value={value}
      placeholder={placeholder}
      maxLength={100}
      onChange={(event) => {
        changed.current = true;
        onName(event.currentTarget.value);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === "Enter") commit();
      }}
    />
  );
}
