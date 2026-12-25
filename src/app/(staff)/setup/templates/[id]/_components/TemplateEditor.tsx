"use client";

import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { useContext, useState } from "react";
import type { Editor, JSONContent } from "@tiptap/react";
import { Button, UnsavedChangesGuard, useDirtyForm } from "@/components/ui";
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
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { PageLetterFields } from "./PageLetterFields";
import { PageMarginFields } from "./PageMarginFields";
import { SectionList } from "./SectionList";
import { DETAIL_KEYS, TemplateDetailsCard } from "./TemplateDetailsCard";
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
  /** Just made and still empty. */
  isNew: boolean;
  /** Who is signed in. */
  userId: string | null;
}

const INITIAL: TemplateActionState = {};

// The template form: details, the sections and the document editor. The bar at the foot says which version saving makes. The document is posted as JSON in a hidden field.
export function TemplateEditor({ template, partials, specs, workspaceMargins, isNew, userId }: TemplateEditorProps) {
  const [json, setJson] = useState<JSONContent | null>(null);
  const [editor, setEditor] = useState<Editor | null>(null);
  const [pageSize, setPageSize] = useState(template.pageSize);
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
  const letter = pageLetterOf(json ?? template.contentJson) ?? DEFAULT_LETTER;
  const status = saveStatusText({ pending, dirty, version: token.version, savedAt: state.savedAt, note: state.note });
  return (
    <>
      <form {...formProps} id="template-form" className="tpl-editor">
        <UnsavedChangesGuard dirty={dirty} />
        <input type="hidden" name="id" value={template.id} />
        <input type="hidden" name="contentJson" value={text} />
        <TemplateDetailsCard template={template} state={state} isNew={isNew} userId={userId} letter={letter} onPageSize={setPageSize}>
          <PageLetterFields value={letter} onChange={(next) => editor && setPageLetter(editor, next)} />
          <PageMarginFields value={ownMarginsOf(json ?? template.contentJson)} workspace={workspaceMargins} onChange={(margins) => editor && setPageMargins(editor, margins)} />
        </TemplateDetailsCard>
      </form>
      {/* Outside the form: its boxes are part of the document, so a save must not send or reset them. */}
      <RichEditor initialJson={template.contentJson} onChange={setJson} onReady={setEditor} paper={{ pageSize, margins: workspaceMargins }} partials={partials} side={(editor) => <SectionList editor={editor} specs={specs} partials={partials} />} />
      <div className="tpl-save-row stuck">
        {/* Beside Save, so a refusal is in view wherever the page is scrolled. */}
        <FormError state={state} shownKeys={DETAIL_KEYS} />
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
