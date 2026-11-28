"use client";

import { useActionState, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { Button, Field, SelectInput, TextInput } from "@/components/ui";
import { RichEditor } from "@/components/editor/RichEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { saveTemplateAction } from "../actions/save-template-action";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../../_shared/failed-field-keys";

export interface TemplateEditorProps {
  template: {
    id: string;
    name: string;
    description: string | null;
    category: string;
    pageSize: string;
    contentJson: unknown;
  };
  partials: readonly PartialOption[];
}

const INITIAL: TemplateActionState = {};

// The template form: details, the document editor and Save. The document is posted as JSON in a hidden field.
export function TemplateEditor({ template, partials }: TemplateEditorProps) {
  const [state, formAction, pending] = useActionState(saveTemplateAction, INITIAL);
  const [json, setJson] = useState<JSONContent | null>(null);
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <form action={formAction} className="tpl-editor">
      <input type="hidden" name="id" value={template.id} />
      <input type="hidden" name="contentJson" value={json ? JSON.stringify(json) : ""} />
      <section className="card">
        <div className="card-h">
          <div className="stack">
            <h2>Details</h2>
            <span className="s">Shown in the template list and in generated documents</span>
          </div>
        </div>
        <div className="tpl-form-grid">
          <Field label="Name">
            <TextInput name="name" defaultValue={state.values?.name ?? template.name} required maxLength={200} />
          </Field>
          <Field label="Category">
            <SelectInput name="category" defaultValue={state.values?.category ?? template.category} options={TEMPLATE_CATEGORY_OPTIONS} />
          </Field>
          <Field label="Page size">
            <SelectInput name="pageSize" defaultValue={state.values?.pageSize ?? template.pageSize} options={PAGE_SIZE_OPTIONS} />
          </Field>
          <Field label="Description">
            <TextInput name="description" defaultValue={state.values?.description ?? template.description ?? ""} maxLength={1000} />
          </Field>
        </div>
      </section>
      <RichEditor initialJson={template.contentJson} onChange={setJson} partials={partials} />
      <div className="tpl-save-row">
        <span className="tpl-status" role="status">
          {state.savedAt ? "Saved " + state.savedAt : ""}
        </span>
        <Button type="submit" variant="primary" disabled={pending}>
          Save
        </Button>
      </div>
      {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
      {messages.map((message, index) => (
        <p key={index} role="alert" className="notice">{message}</p>
      ))}
    </form>
  );
}
