"use client";

import { useEffect, useRef, useState } from "react";
import { Field, FieldWarning } from "@/components/ui";
import { markDialogDirty } from "@/components/ui/mark-dialog-dirty";
import { insertNameAt } from "../_lib/insert-name-at";
import { unknownNames } from "../_lib/unknown-names";
import { InsertNameMenu, type InsertNameMenuProps } from "./InsertNameMenu";

const LIMIT = 240;

export interface FileNameBoxProps {
  label: string;
  /** The form field name, when the box is posted with a form. */
  name?: string;
  value: string;
  onChange: (value: string) => void;
  variables: InsertNameMenuProps["variables"];
  questions: InsertNameMenuProps["questions"];
  /** Every name the text may use in square brackets. Any other is flagged, but still saved. */
  known: readonly string[];
}

// A file name pattern box with an "Insert" button. A chosen part goes where the cursor was last (at the end when the box was never
// used, or all its text is selected), over any selected words, and the cursor comes back just after it.
export function FileNameBox({ label, name, value, onChange, variables, questions, known }: FileNameBoxProps) {
  // The text an insert would have made too long: the warning stays only while the box still holds it.
  const [refused, setRefused] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const selection = useRef<{ start: number; end: number } | null>(null);
  // A new object for each insert, so the effect runs after an insert that leaves the text as it was, and never after typing.
  const [caret, setCaret] = useState<{ at: number } | null>(null);
  // Runs once the box holds the new text, and after the closed menu has handed focus back to its button.
  useEffect(() => {
    if (box.current && caret) {
      box.current.focus();
      box.current.setSelectionRange(caret.at, caret.at);
    }
  }, [caret]);
  const insert = (part: string) => {
    // Tab into a box selects all of it. Nobody chose those words, so the part goes at the end instead of replacing them.
    const chosen = selection.current && !(selection.current.start === 0 && selection.current.end === value.length) ? selection.current : null;
    const next = insertNameAt(value, part, chosen?.start ?? null, chosen?.end ?? null);
    // maxLength only stops typing, so an insert is checked here.
    setRefused(next.text.length > LIMIT ? value : null);
    if (next.text.length > LIMIT) return;
    setCaret({ at: next.caret });
    selection.current = { start: next.caret, end: next.caret };
    onChange(next.text);
    // No typing event fires, so a side panel is told there is something to lose.
    if (box.current) markDialogDirty(box.current);
  };
  const unknown = unknownNames(value, known);
  const warning = refused === value
    ? "A file name can be " + LIMIT + " characters at most. Remove some text to add more."
    : unknown.length === 0
      ? null
      : "Not a name we know: " + unknown.map((part) => "[" + part + "]").join(", ") + ". It will show as nothing.";
  return (
    <div className="stack file-name-box">
      <Field label={label}>
        {/* A plain input with TextInput's class: TextInput's props type does not allow a ref, and the cursor needs one. */}
        <input
          ref={box}
          className="input"
          name={name}
          value={value}
          maxLength={LIMIT}
          onChange={(event) => {
            setRefused(null);
            onChange(event.target.value);
          }}
          onSelect={(event) => {
            selection.current = { start: event.currentTarget.selectionStart ?? value.length, end: event.currentTarget.selectionEnd ?? value.length };
          }}
        />
      </Field>
      {/* At the right: the list hangs from the button's right edge and would be cut off at the left of a side panel. */}
      <div className="acts end">
        <InsertNameMenu label={"Insert into " + label} variables={variables} questions={questions} onInsert={insert} />
      </div>
      <FieldWarning>{warning}</FieldWarning>
    </div>
  );
}
