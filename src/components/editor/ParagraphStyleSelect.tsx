"use client";

import type { Editor } from "@tiptap/react";
import { headingValue, type HeadingValue } from "./heading-value";
import { setHeading } from "./set-heading";

const OPTIONS: readonly { value: HeadingValue; label: string }[] = [
  { value: "p", label: "Paragraph" },
  { value: "h1", label: "Heading 1" },
  { value: "h2", label: "Heading 2" },
  { value: "h3", label: "Heading 3" },
];

// Whether the paragraph the cursor is in is a heading, and which.
export function ParagraphStyleSelect({ editor }: { editor: Editor }) {
  return (
    <select className="input" aria-label="Paragraph style" value={headingValue(editor)} onChange={(event) => setHeading(editor, event.target.value as HeadingValue)}>
      {OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
