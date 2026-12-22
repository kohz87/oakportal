"use client";

import { startTransition, useActionState, useState, type FormEvent, type ReactNode } from "react";
import type { JSONContent } from "@tiptap/react";
import { UnsavedChangesGuard } from "@/components/ui";
import { RichEditor } from "@/components/editor/RichEditor";
import { isTiptapNode } from "@/lib/templates/is-tiptap-node";
import type { PartialOption } from "@/components/editor/PartialMenu";
import type { TemplateActionState } from "../../../_lib/template-action-state";
import { savePartialAction } from "../actions/save-partial-action";
import { PublishDialog } from "./PublishDialog";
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
  // Every template that prints the partial: publishing asks first and names them.
  usedIn?: readonly { id: string; name: string }[];
  // Whether the editor is showing an unpublished draft.
  hasDraft: boolean;
  // The published version and the draft's save time the page loaded with; the save is refused if either has changed since.
  version: number;
  draftSavedAt: string | null;
}

const INITIAL: TemplateActionState = {};

// The partial: the wording in the editor card, with a "…" at the end of the format toolbar for its details (reference name, display name, category and description;
// they travel with the form as hidden fields). The header buttons publish it, or keep it as a draft (the intent field).
export function PartialEditor({ partial, partials, hasDraft, version, draftSavedAt, usedIn = [], children }: PartialEditorProps) {
  const docOf = (value: unknown): JSONContent | null => (isTiptapNode(value) ? value : null);
  const detailsFrom = (source: PartialEditorProps["partial"]): PartialDetails => ({
    name: source.name,
    displayName: source.displayName ?? "",
    category: source.category,
    description: source.description ?? "",
  });
  // Everything a save sends, as one string, to tell what is on screen from what was last saved.
  const snapshot = (content: string, value: PartialDetails) => JSON.stringify([content, value.name, value.displayName, value.category, value.description]);
  const textOf = (doc: JSONContent | null) => (doc ? JSON.stringify(doc) : "");
  const loaded = () => snapshot(textOf(docOf(partial.contentJson)), detailsFrom(partial));
  const [saved, setSaved] = useState(loaded);
  // Set by a publish from this form while a draft existed, until that draft has gone from the page.
  const [published, setPublished] = useState<string | null>(null);
  const save = async (previous: TemplateActionState, formData: FormData) => {
    const result = await savePartialAction(previous, formData);
    if (result.ok) {
      const field = (name: string) => String(formData.get(name) ?? "");
      const sent = snapshot(field("contentJson"), { name: field("name"), displayName: field("displayName"), category: field("category"), description: field("description") });
      setSaved(sent);
      if (hasDraft && result.saved !== "draft" && result.seen) setPublished(sent);
    }
    return result;
  };
  const [state, formAction, pending] = useActionState(save, INITIAL);
  // Starts from what the editor shows, so a save before any typing does not send empty wording.
  const [json, setJson] = useState<JSONContent | null>(() => docOf(partial.contentJson));
  const [details, setDetails] = useState<PartialDetails>(() => ({ ...detailsFrom(partial), ...state.values }) as PartialDetails);
  const current = snapshot(textOf(json), details);
  const [seenDraft, setSeenDraft] = useState(hasDraft);
  // The version and draft time the next save carries: from the page when the editor opens or is reset with it, and from this form's own save.
  // A page refresh for another reason (a company picked in the top bar) must not give old wording a newer token.
  const [token, setToken] = useState(() => ({ version, draftSavedAt }));
  const [appliedSeen, setAppliedSeen] = useState(state.seen);
  const [resets, setResets] = useState(0);
  if (state.seen !== appliedSeen) {
    setAppliedSeen(state.seen);
    if (state.seen) setToken(state.seen);
  }
  // A discarded (or published) draft is gone: show the published partial again, so the discarded text cannot be sent.
  // Not when this form published it and the person has typed on since: that typing stays, still unsaved.
  if (seenDraft !== hasDraft) {
    setSeenDraft(hasDraft);
    setPublished(null);
    if (!hasDraft && (published === null || published === current)) {
      setJson(docOf(partial.contentJson));
      setDetails(detailsFrom(partial));
      setSaved(loaded());
      setResets(resets + 1);
      setToken({ version, draftSavedAt });
    }
  }
  // What a publish would send, while it waits for the person to agree.
  const [asking, setAsking] = useState<FormData | null>(null);
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    const sent = new FormData(event.currentTarget);
    // A second save while one is running would carry the old token and be refused, so it is skipped.
    const ask = !pending && sent.get("intent") !== "draft" && usedIn.length > 0;
    if (pending || ask) event.preventDefault();
    if (ask) setAsking(sent);
  };
  const publish = () => {
    if (asking) startTransition(() => formAction(asking));
    setAsking(null);
  };
  const messages = Object.values(state.fieldErrors ?? {}).flat();
  return (
    <>
      <UnsavedChangesGuard dirty={current !== saved} />
      <PublishDialog open={asking !== null} templates={usedIn} onConfirm={publish} onCancel={() => setAsking(null)} />
      <section className="card grow tpl-partial-card">
        <form id="partial-form" action={formAction} onSubmit={onSubmit} className="stack tpl-partial">
          <input type="hidden" name="id" value={partial.id} />
          <input type="hidden" id="partial-intent" name="intent" defaultValue="publish" />
          <input type="hidden" name="seenVersion" value={token.version} />
          <input type="hidden" name="seenDraftAt" value={token.draftSavedAt ?? ""} />
          <input type="hidden" name="name" value={details.name} />
          <input type="hidden" name="displayName" value={details.displayName} />
          <input type="hidden" name="category" value={details.category} />
          <input type="hidden" name="description" value={details.description} />
          <input type="hidden" name="contentJson" value={textOf(json)} />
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
