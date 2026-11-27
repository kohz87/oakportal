"use client";

import { useActionState, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { RichEditor } from "@/components/editor/RichEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { PARTIAL_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { savePartialAction } from "../actions/save-partial-action";

export interface PartialEditorProps {
  // The other live partials, for "Insert partial". The partial being edited is left out.
  partials: readonly PartialOption[];
  partial: {
    id: string;
    name: string;
    displayName: string | null;
    description: string | null;
    category: string;
    contentJson: unknown;
  };
}

const INITIAL: TemplateActionState = {};

// The partial form: the wording, then reference and display name. The header button publishes it (it submits this form).
export function PartialEditor({ partial, partials }: PartialEditorProps) {
  const [state, formAction] = useActionState(savePartialAction, INITIAL);
  const [json, setJson] = useState<JSONContent | null>(null);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form id="partial-form" action={formAction} className="stack tpl-partial">
      <input type="hidden" name="id" value={partial.id} />
      <input type="hidden" name="contentJson" value={json ? JSON.stringify(json) : ""} />
      <RichEditor initialJson={partial.contentJson} onChange={setJson} partials={partials} compact />
      <p className="foot-note">Fields in purple are filled in from the company record when a document is generated.</p>
      <div className="tpl-form-grid">
        <Field label="Reference name">
          <TextInput name="name" defaultValue={state.values?.name ?? partial.name} required maxLength={100} pattern="[a-z][a-z0-9_-]*" />
        </Field>
        <Field label="Display name">
          <TextInput name="displayName" defaultValue={state.values?.displayName ?? partial.displayName ?? ""} maxLength={200} />
        </Field>
        <Field label="Category">
          <SelectInput name="category" defaultValue={state.values?.category ?? partial.category} options={PARTIAL_CATEGORY_OPTIONS} />
        </Field>
        <Field label="Description">
          <TextInput name="description" defaultValue={state.values?.description ?? partial.description ?? ""} maxLength={1000} />
        </Field>
      </div>

      <div className="tpl-save-row">
        <span className="tpl-status" role="status">
          {state.savedAt ? "Published " + state.savedAt : ""}
        </span>
      </div>
      {state.error ? <p role="alert" className="notice">{state.error}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
    </form>
  );
}
