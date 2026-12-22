"use client";

import type { Editor } from "@tiptap/react";
import { Field, TextInput, TogglePill } from "@/components/ui";
import { setSignatureAttrs } from "@/components/editor/set-signature-attrs";
import type { SelectedSignature } from "@/components/editor/selected-signature";
import { SIGNATURE_FIELDS, type SignatureField } from "@/lib/templates/sections/oak-node-schemas";

const LINES: Record<SignatureField, string> = { signature: "Room to sign", name: "Name", date: "Date" };

// The settings of the signature block that is selected in the text: what the person signs as, and its lines.
export function SignatureSettings({ editor, signature }: { editor: Editor; signature: SelectedSignature }) {
  const { role, fields } = signature.attrs;
  const set = (changes: Partial<SelectedSignature["attrs"]>) => editor.view.dispatch(setSignatureAttrs(editor.state, signature, changes));
  return (
    <section className="card" aria-label="Settings of the signature block">
      <Field label="Signs as">
        <TextInput value={role} maxLength={200} placeholder="Director" onChange={(event) => set({ role: event.target.value })} />
        <span className="foot-note">Printed under the name. In a section printed for each person, the block is for that person.</span>
      </Field>
      {SIGNATURE_FIELDS.map((field) => (
        <TogglePill
          key={field}
          label={LINES[field]}
          checked={fields.includes(field)}
          // A block needs at least one line.
          disabled={fields.length === 1 && fields.includes(field)}
          onChange={(on) => set({ fields: SIGNATURE_FIELDS.filter((one) => (one === field ? on : fields.includes(one))) })}
        />
      ))}
    </section>
  );
}
