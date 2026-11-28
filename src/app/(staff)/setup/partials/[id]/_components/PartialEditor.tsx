"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import { RichEditor } from "@/components/editor/RichEditor";
import type { PartialOption } from "@/components/editor/PartialMenu";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { savePartialAction } from "../actions/save-partial-action";
import { PartialDetailsMenu, type PartialDetails } from "./PartialDetailsMenu";
import { formSummaryText } from "../../../../_shared/form-summary-text";
import { failedFieldKeys } from "../../../../_shared/failed-field-keys";

export interface PartialEditorProps {
  // The side cards (preview, used in, versions).
  children?: ReactNode;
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

// The partial: the wording in the editor card, with a "…" at the end of the format toolbar for its details (reference name, display name, category and description;
// they travel with the form as hidden fields). The header buttons publish it, or keep it as a draft (the intent field).
export function PartialEditor({ partial, partials, children }: PartialEditorProps) {
  const [state, formAction] = useActionState(savePartialAction, INITIAL);
  const [json, setJson] = useState<JSONContent | null>(null);
  const [details, setDetails] = useState<PartialDetails>({
    name: state.values?.name ?? partial.name,
    displayName: state.values?.displayName ?? partial.displayName ?? "",
    category: state.values?.category ?? partial.category,
    description: state.values?.description ?? partial.description ?? "",
  });
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <>
      <section className="card grow tpl-partial-card">
        <form id="partial-form" action={formAction} className="stack tpl-partial">
          <input type="hidden" name="id" value={partial.id} />
          <input type="hidden" id="partial-intent" name="intent" defaultValue="publish" />
          <input type="hidden" name="name" value={details.name} />
          <input type="hidden" name="displayName" value={details.displayName} />
          <input type="hidden" name="category" value={details.category} />
          <input type="hidden" name="description" value={details.description} />
          <input type="hidden" name="contentJson" value={json ? JSON.stringify(json) : ""} />
          <RichEditor initialJson={partial.contentJson} onChange={setJson} partials={partials} compact toolbarEnd={<PartialDetailsMenu value={details} onChange={setDetails} />} />
          <p className="foot-note">Fields in purple are filled in from the company record when a document is generated.</p>
          <div className="tpl-save-row">
            <span className="tpl-status" role="status">
              {state.savedAt ? (state.saved === "draft" ? "Draft saved " : "Published ") + state.savedAt : ""}
            </span>
          </div>
          {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
          {messages.map((message, index) => (
            <p key={index} role="alert" className="notice">{message}</p>
          ))}
        </form>
      </section>
      <div className="side-col">
        {children}
      </div>
    </>
  );
}
