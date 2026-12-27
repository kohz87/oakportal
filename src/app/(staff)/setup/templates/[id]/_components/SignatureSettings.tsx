"use client";

import type { Editor } from "@tiptap/react";
import { Field, SelectInput, TextInput, TogglePill } from "@/components/ui";
import { setSignatureAttrs } from "@/components/editor/set-signature-attrs";
import type { SelectedSignature } from "@/components/editor/selected-signature";
import { SIGNATURE_FIELDS, SIGNATURE_PURPOSES, type SignatureField, type SignaturePurpose } from "@/lib/templates/sections/oak-node-schemas";
import { SIGNATURE_PURPOSE_LABELS } from "@/lib/templates/signatures/signature-purpose-labels";

const LINES: Record<SignatureField, string> = { signature: "Room to sign", name: "Name", date: "Date" };

// The settings of the signature block that is selected in the text: what the person signs as, and its lines.
export function SignatureSettings({ editor, signature }: { editor: Editor; signature: SelectedSignature }) {
  const { role, fields, purpose } = signature.attrs;
  const set = (changes: Partial<SelectedSignature["attrs"]>) => editor.view.dispatch(setSignatureAttrs(editor.state, signature, changes));
  return (
    <section className="card" aria-label="Settings of the signature block">
      <Field label="Whose signature">
        <SelectInput
          value={purpose ?? ""}
          options={[{ value: "", label: "The person of its section" }, ...SIGNATURE_PURPOSES.map((value) => ({ value, label: SIGNATURE_PURPOSE_LABELS[value] }))]}
          onChange={(event) => set({ purpose: (event.target.value || null) as SignaturePurpose | null })}
        />
        <span className="foot-note">Shown when the document goes out for signing. It is not printed.</span>
      </Field>
      <Field label="Signs as">
        <TextInput value={role} maxLength={200} placeholder="Director" onChange={(event) => set({ role: event.target.value })} />
        <span className="foot-note">Printed under the name. In a section printed for each person, the block is for that person. For each director, “Director” prints the post they hold, such as Nominee director.</span>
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
