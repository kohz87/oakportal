"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { Field, SelectInput, TextInput } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { RichEditor } from "@/components/editor/RichEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { saveTemplateAction } from "../actions/save-template-action";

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

// The template form: details, the document editor. Save is in the page head. The document is posted as JSON in a hidden field.
export function TemplateEditor({ template, partials }: TemplateEditorProps) {
  const { state, formProps } = useKeptForm(saveTemplateAction, INITIAL);
  const [json, setJson] = useState<JSONContent | null>(null);
  const errors = state.fieldErrors ?? {};
  return (
    <form {...formProps} id="template-form" className="tpl-editor">
      <input type="hidden" name="id" value={template.id} />
      <input type="hidden" name="contentJson" value={json ? JSON.stringify(json) : ""} />
      {/* Save is in the page head; what it did, or why it failed, shows up here next to it. Before a save the row takes no room,
          but stays mounted so the status is announced when it fills. */}
      <div className={state.savedAt ? "tpl-save-row" : "sr-only"}>
        <span className="tpl-status" role="status">
          {state.savedAt ? "Saved " + state.savedAt : ""}
        </span>
      </div>
      <FormError state={state} shownKeys={["name", "category", "pageSize", "description"]} />
      <section className="card">
        <div className="card-h">
          <div className="stack">
            <h2>Details</h2>
            <span className="s">Shown in the template list and in generated documents</span>
          </div>
        </div>
        <div className="tpl-form-grid">
          <Field label="Name">
            <TextInput name="name" defaultValue={state.values?.name ?? template.name} required maxLength={200} aria-invalid={errors.name ? true : undefined} />
            <FieldMessages name="name" messages={errors.name} />
          </Field>
          <Field label="Category">
            <SelectInput name="category" defaultValue={state.values?.category ?? template.category} options={TEMPLATE_CATEGORY_OPTIONS} />
            <FieldMessages name="category" messages={errors.category} />
          </Field>
          <Field label="Page size">
            <SelectInput name="pageSize" defaultValue={state.values?.pageSize ?? template.pageSize} options={PAGE_SIZE_OPTIONS} />
            <FieldMessages name="pageSize" messages={errors.pageSize} />
          </Field>
          <Field label="Description">
            <TextInput name="description" defaultValue={state.values?.description ?? template.description ?? ""} maxLength={1000} />
            <FieldMessages name="description" messages={errors.description} />
          </Field>
        </div>
      </section>
      <RichEditor initialJson={template.contentJson} onChange={setJson} partials={partials} />
    </form>
  );
}
