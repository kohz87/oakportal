"use client";

import { useState } from "react";
import { fieldInputValue } from "@/lib/live-doc/field-input-value";
import { printFieldValue } from "@/lib/live-doc/print-field-value";
import type { FieldSpec, FieldType } from "@/lib/templates/fields/field-spec";
import type { AnswerMark } from "../_lib/answer-mark";
import { FieldInput } from "../../generate/_components/FieldInput";

export interface PersonDateBoxProps {
  label: string;
  /** What is asked: a date, unless it is said. */
  type?: FieldType;
  mark?: AnswerMark;
  /** As the document prints it: "1 Dec 2026". */
  value: string;
  onChange: (printed: string) => void;
}

// A date, a number or an amount of a listed person, in the box of its kind: the day of appointment in a date box with Today. What is typed stays in the box while the document gets it printed.
export function PersonDateBox({ label, type: kind = "date", mark, value, onChange }: PersonDateBoxProps) {
  const spec: FieldSpec = { key: "person.date", label, type: kind, choices: [], source: "set" };
  const [typed, setTyped] = useState<{ text: string; value: string } | null>(null);
  const type = (text: string) => {
    const printed = printFieldValue(spec, text).trim();
    setTyped({ text, value: printed });
    onChange(printed);
  };
  return <FieldInput spec={spec} mark={mark} name="live-field" value={typed?.value === value ? typed.text : fieldInputValue(value, kind)} onChange={type} />;
}
