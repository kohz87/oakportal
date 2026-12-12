"use client";

import { useActionState, useState, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import { RichEditor } from "@/components/editor/RichEditor";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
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
  // Whether the editor is showing an unpublished draft.
  hasDraft: boolean;
}

const INITIAL: TemplateActionState = {};

// The partial: the wording in the editor card, with a "…" at the end of the format toolbar for its details (reference name, display name, category and description;
// they travel with the form as hidden fields). The header buttons publish it, or keep it as a draft (the intent field).
export function PartialEditor({ partial, partials, hasDraft, children }: PartialEditorProps) {
  const [state, formAction] = useActionState(savePartialAction, INITIAL);
  const docOf = (value: unknown): JSONContent | null => (isTiptapNode(value) ? value : null);
  const detailsFrom = (source: PartialEditorProps["partial"]): PartialDetails => ({
    name: source.name,
    displayName: source.displayName ?? "",
    category: source.category,
    description: source.description ?? "",
  });
  // Starts from what the editor shows, so a save before any typing does not send empty wording.
  const [json, setJson] = useState<JSONContent | null>(() => docOf(partial.contentJson));
  const [details, setDetails] = useState<PartialDetails>(() => ({ ...detailsFrom(partial), ...state.values }) as PartialDetails);
  const [seenDraft, setSeenDraft] = useState(hasDraft);
  const [resets, setResets] = useState(0);
  // A discarded (or published) draft is gone: show the published partial again, so the discarded text cannot be sent.
  if (seenDraft !== hasDraft) {
    setSeenDraft(hasDraft);
    if (!hasDraft) {
      setJson(docOf(partial.contentJson));
      setDetails(detailsFrom(partial));
      setResets(resets + 1);
    }
  }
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
          <div className={state.savedAt ? "tpl-save-row" : "sr-only"}>
            <span className="tpl-status" role="status">
              {state.savedAt ? (state.saved === "draft" ? "Draft saved " : "Published ") + state.savedAt : ""}
            </span>
          </div>
          {formSummaryText(state, failedFieldKeys(state)) ? <p role="alert" className="notice">{formSummaryText(state, failedFieldKeys(state))}</p> : null}
          {messages.map((message, index) => (
            <p key={index} role="alert" className="notice">{message}</p>
          ))}
          <RichEditor key={resets} initialJson={partial.contentJson} onChange={setJson} partials={partials} compact toolbarEnd={<PartialDetailsMenu value={details} onChange={setDetails} />} />
          <p className="foot-note">Fields in purple are filled in from the company record when a document is generated.</p>
        </form>
      </section>
      <div className="side-col">
        {children}
      </div>
    </>
  );
}
