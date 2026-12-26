"use client";

import type { Editor } from "@tiptap/react";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { setPageLetter } from "@/components/editor/set-page-letter";
import { setPageMargins } from "@/components/editor/set-page-margins";
import { Button, Dialog, Field, SelectInput, TextInput } from "@/components/ui";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import type { TemplateValues } from "../_lib/template-values";
import { PageLetterFields } from "./PageLetterFields";
import { PageMarginFields } from "./PageMarginFields";

export interface TemplateDetailsDialogProps {
  editor: Editor;
  values: TemplateValues;
  /** The page margins it prints with while it has none of its own. */
  workspaceMargins: PageMargins;
  /** What the last publish refused, by field. */
  errors: Record<string, string[]>;
  onChange: (changes: Partial<TemplateValues>) => void;
  onClose: () => void;
}

// The details of a template and how its page looks. The paper behind it follows at once; Publish keeps them with the text.
export function TemplateDetailsDialog({ editor, values, workspaceMargins, errors, onChange, onClose }: TemplateDetailsDialogProps) {
  const { doc } = editor.state;
  return (
    <Dialog open onClose={onClose} label="Details" keepWhenTyped>
      <h2>Details</h2>
      <div className="tpl-form-grid">
        <Field label="Name">
          <TextInput name="name" value={values.name} maxLength={200} aria-invalid={errors.name ? true : undefined} onChange={(event) => onChange({ name: event.target.value })} />
          <FieldMessages name="name" messages={errors.name} />
        </Field>
        <Field label="Category">
          <SelectInput name="category" value={values.category} options={TEMPLATE_CATEGORY_OPTIONS} onChange={(event) => onChange({ category: event.target.value })} />
        </Field>
        <Field label="Page size">
          <SelectInput name="pageSize" value={values.pageSize} options={PAGE_SIZE_OPTIONS} onChange={(event) => onChange({ pageSize: event.target.value })} />
        </Field>
        <PageLetterFields value={pageLetterOf(doc.toJSON()) ?? DEFAULT_LETTER} onChange={(letter) => setPageLetter(editor, letter)} />
        <PageMarginFields value={ownMarginsOf(doc.toJSON())} workspace={workspaceMargins} onChange={(margins) => setPageMargins(editor, margins)} />
        <Field label="Description">
          <TextInput name="description" value={values.description} maxLength={1000} onChange={(event) => onChange({ description: event.target.value })} />
          <FieldMessages name="description" messages={errors.description} />
        </Field>
      </div>
      <div className="acts end">
        <Button variant="primary" onClick={onClose}>Done</Button>
      </div>
    </Dialog>
  );
}
