"use client";

import { useState } from "react";
import { Field, FieldWarning, TextArea } from "@/components/ui";
import { canEditInfoHtml } from "../_lib/can-edit-info-html";
import { InfoTextEditor } from "./InfoTextEditor";

export interface HtmlOrSourceEditorProps {
  /** The stored HTML. Only its first value decides the mode; later edits keep the mode. */
  value: string;
  onChange: (html: string) => void;
  label: string;
  minHeight?: number;
}

// The text editor when the stored HTML holds only what the editor can show; otherwise the HTML source in a box, with a plain
// notice, so no formatting (tables, headings, images, spans) is lost by a keystroke. The mode is decided once, when the box
// opens, so adding a link or typing never flips it.
export function HtmlOrSourceEditor({ value, onChange, label, minHeight }: HtmlOrSourceEditorProps) {
  const [editable] = useState(() => canEditInfoHtml(value));
  if (editable) return <InfoTextEditor label={label} value={value} onChange={onChange} minHeight={minHeight} />;
  return (
    <div className="stack">
      <FieldWarning>This text uses formatting the editor cannot show, so it is shown as HTML source.</FieldWarning>
      <Field label="Edit HTML">
        <TextArea rows={8} aria-label={label + ": HTML source"} value={value} onChange={(event) => onChange(event.target.value)} />
      </Field>
    </div>
  );
}
