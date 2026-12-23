"use client";

import { useState } from "react";
import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { FieldInput } from "../../generate/_components/FieldInput";

export interface PersonDateBoxProps {
  label: string;
  /** As the document prints it: "1 Dec 2026". */
  value: string;
  onChange: (printed: string) => void;
}

// The date of a listed person, such as the day of appointment, in a date box with Today. What is typed stays in the box while the document gets it printed.
export function PersonDateBox({ label, value, onChange }: PersonDateBoxProps) {
  const spec: FieldSpec = { key: "person.date", label, type: "date", choices: [], source: "set" };
  const [typed, setTyped] = useState<{ text: string; value: string } | null>(null);
  const type = (text: string) => {
    const printed = printFieldValue(spec, text).trim();
    setTyped({ text, value: printed });
    onChange(printed);
  };
  return <FieldInput spec={spec} name="live-field" value={typed?.value === value ? typed.text : fieldInputValue(value, "date")} onChange={type} />;
}
