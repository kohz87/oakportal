"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useContext, useState } from "react";
import type { Editor, JSONContent } from "@tiptap/react";
import { Button, Field, SelectInput, TextInput, UnsavedChangesGuard, useDirtyForm } from "@/components/ui";
import { FieldMessages } from "@/app/(staff)/_shared/FieldMessages";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { setPageMargins } from "@/components/editor/set-page-margins";
import { ownMarginsOf } from "@/lib/templates/margins/own-margins-of";
import type { PageMargins } from "@/lib/templates/template-page-css";
import { setPageLetter } from "@/components/editor/set-page-letter";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import { RichEditor } from "@/components/editor/RichEditor";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import type { PartialOption } from "@/components/editor/PartialMenu";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_OPTIONS } from "../../../_lib/template-options";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { PageLetterFields } from "./PageLetterFields";
import { PageMarginFields } from "./PageMarginFields";
import { SectionList } from "./SectionList";
import { saveStatusText } from "../_lib/save-status-text";
import { saveTemplateAction } from "../actions/save-template-action";
import { TemplateVersionContext } from "./template-version-context";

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
  /** The questions the saved template asks, with their types: a section's rule offers their answers. */
  specs: readonly FieldSpec[];
  /** The page margins it prints with while it has none of its own. */
  workspaceMargins: PageMargins;
}

const INITIAL: TemplateActionState = {};

// The template form: details, the sections and the document editor. The bar at the foot says which version saving makes. The document is posted as JSON in a hidden field.
export function TemplateEditor({ template, partials, specs, workspaceMargins }: TemplateEditorProps) {
  const [json, setJson] = useState<JSONContent | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  // The document editor is not a form field: its text is compared with what the last successful save sent, so typing
  // while a save is on its way still counts as unsaved.
  const [savedText, setSavedText] = useState("");
  const token = useContext(TemplateVersionContext);
  const save = async (previous: TemplateActionState, formData: FormData) => {
    const result = await token.save(
      (seenVersion) => {
        formData.set("seenVersion", String(seenVersion));
        return saveTemplateAction(previous, formData);
      },
      (saved) => saved.seen?.version,
    );
    if (result.ok) setSavedText(String(formData.get("contentJson") ?? ""));
    return result;
  };
  const { state, pending, blocked, formProps } = useKeptForm(save, INITIAL);
  const text = json ? JSON.stringify(json) : "";
  const fieldsChanged = useDirtyForm(formProps.ref);
  const dirty = fieldsChanged || text !== savedText;
  const errors = state.fieldErrors ?? {};
  const status = saveStatusText({ pending, dirty, version: token.version, savedAt: state.savedAt, note: state.note });
  return (
    <>
      <form {...formProps} id="template-form" className="tpl-editor">
        <UnsavedChangesGuard dirty={dirty} />
        <input type="hidden" name="id" value={template.id} />
        <input type="hidden" name="contentJson" value={text} />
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
            <PageLetterFields value={pageLetterOf(json ?? template.contentJson) ?? DEFAULT_LETTER} onChange={(letter) => editor && setPageLetter(editor, letter)} />
            <PageMarginFields value={ownMarginsOf(json ?? template.contentJson)} workspace={workspaceMargins} onChange={(margins) => editor && setPageMargins(editor, margins)} />
            <Field label="Description">
              <TextInput name="description" defaultValue={state.values?.description ?? template.description ?? ""} maxLength={1000} />
              <FieldMessages name="description" messages={errors.description} />
            </Field>
          </div>
        </section>
      </form>
      {/* Outside the form: its boxes are part of the document, so a save must not send or reset them. */}
      <RichEditor initialJson={template.contentJson} onChange={setJson} onReady={setEditor} partials={partials} side={(editor) => <SectionList editor={editor} specs={specs} partials={partials} />} />
      <div className="tpl-save-row stuck">
        {/* Beside Save, so a refusal is in view wherever the page is scrolled. */}
        <FormError state={state} shownKeys={["name", "category", "pageSize", "description"]} />
        <span className="tpl-status" role="status">
          {status}
        </span>
        <Button type="submit" form="template-form" variant="primary" disabled={blocked}>
          Save template
        </Button>
      </div>
    </>
  );
}
