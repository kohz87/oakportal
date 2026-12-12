"use client";

import { useState } from "react";
import { Button, Dialog, TextInput } from "@/components/ui";
import { previewLines } from "../_lib/preview-lines";
import type { PageSize, SignField } from "../_lib/signing-model";

const LIMIT = 500;

// The small dialog for a text, name, company or title box. A name box opens with the signer's name filled in. The fit check is
// a warning only: the server decides what is kept.
export function TextFieldDialog({
  field,
  value,
  prefill,
  box,
  problem,
  onSave,
  onClose,
}: {
  field: SignField;
  value: string;
  prefill: string;
  box: PageSize | null;
  problem: string;
  onSave(value: string): void;
  onClose(): void;
}) {
  const [draft, setDraft] = useState(value || prefill);
  const tooLong = draft.length > LIMIT;
  const context = typeof document === "undefined" ? null : document.createElement("canvas").getContext("2d");
  if (context) context.font = "100px Helvetica, Arial, sans-serif";
  const measure = (text: string, size: number) => (context ? context.measureText(text).width * (size / 100) : [...text].length * size * 0.5);
  const overflows = box ? previewLines(draft, box.width, box.height, measure).some((line) => line.over) : false;

  return (
    <Dialog open onClose={onClose} label={field.name}>
      <h2>{field.name}</h2>
      <p className="foot-note">{`Page ${field.page} of ${field.documentName}`}</p>
      <form
        className="sgn-form"
        onSubmit={(event) => {
          event.preventDefault();
          if (!tooLong) onSave(draft.trim());
        }}
      >
        <TextInput aria-label={field.name} value={draft} onChange={(event) => setDraft(event.target.value)} />
        <p className="foot-note">{`${draft.length} of ${LIMIT} characters. It must also fit its box on the page.`}</p>
        {tooLong ? (
          <p className="form-error" role="alert">
            Use up to 500 characters.
          </p>
        ) : null}
        {!tooLong && overflows ? <p className="foot-note">This does not fit its box. Shorten it.</p> : null}
        {problem ? (
          <p className="form-error" role="alert">
            {problem}
          </p>
        ) : null}
        <div className="acts">
          <Button onClick={onClose}>Cancel</Button>
          {value ? <Button onClick={() => onSave("")}>Clear</Button> : null}
          <Button type="submit" variant="primary" disabled={tooLong}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
