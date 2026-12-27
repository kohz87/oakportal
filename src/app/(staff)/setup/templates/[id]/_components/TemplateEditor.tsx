"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { Editor } from "@tiptap/react";
import { FormError } from "@/app/(staff)/_shared/FormError";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { putLink } from "@/components/editor/put-link";
import { showStrayLink } from "@/components/editor/show-stray-link";
import { strayLinkPlace } from "@/components/editor/stray-link-place";
import { RichEditor } from "@/components/editor/RichEditor";
import { ZoomControl } from "@/components/editor/sheets/ZoomControl";
import { Button, Dialog, PageHead, UnsavedChangesGuard, useToast } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { hasWords } from "@/lib/templates/has-words";
import { incomingClashes } from "@/lib/templates/own-fields/incoming-clashes";
import { specsNow } from "@/lib/templates/own-fields/specs-now";
import { DOCUMENT_FONTS } from "@/lib/templates/letter/document-fonts";
import { DEFAULT_LETTER } from "@/lib/templates/letter/page-letter";
import { pageLetterOf } from "@/lib/templates/letter/page-letter-of";
import type { RunningChrome } from "@/lib/templates/letterhead-chrome";
import type { SeenZoom } from "@/lib/templates/sheets/sheet-zoom";
import type { TemplateSwitchKind } from "@/lib/templates/switch/template-switch-types";
import type { PageMargins } from "@/lib/templates/template-page-css";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { PAGE_SIZE_OPTIONS, TEMPLATE_CATEGORY_LABELS } from "../../../_lib/template-options";
import { TemplateMoreMenu } from "../../_components/TemplateMoreMenu";
import { saveStatusText } from "../_lib/save-status-text";
import { unknownFieldsNote } from "../_lib/unknown-fields-note";
import { useLibraryWords } from "../_lib/use-library-words";
import { useTemplatePage } from "../_lib/use-template-page";
import { PublishQuestions, type PublishQuestion } from "./PublishQuestions";
import { SectionsSwitch } from "./SectionsSwitch";
import { TemplateDetailsDialog } from "./TemplateDetailsDialog";
import { TemplateScreenContext } from "./template-screen-context";
import { TemplateSections } from "./TemplateSections";
import { TurnedNote } from "./TurnedNote";

export interface TemplateEditorProps {
  template: { id: string; name: string; description: string | null; category: string; pageSize: string; isActive: boolean };
  /** Its text with everything it prints as a section. */
  doc: TiptapNode;
  /** That text is not stored this way yet. */
  turned: boolean;
  /** What there is to know about how it was turned. */
  notes?: readonly string[];
  library: readonly LibrarySection[];
  /** The wording of the library's sections that are in it, by reference name. */
  words: Readonly<Record<string, TiptapNode>>;
  /** The questions the published template asks, with their types: a section's rule offers their answers. */
  specs: readonly FieldSpec[];
  /** The page margins it prints with while it has none of its own. */
  workspaceMargins: PageMargins;
  /** The header and footer on every page, when the workspace has a letterhead. */
  letterhead?: RunningChrome | null;
  can: { update: boolean; duplicate: boolean; delete: boolean; share: boolean };
  switchKind?: TemplateSwitchKind;
  /** The buttons of the head, before its menu. */
  actions: ReactNode;
  /** What stands between the head and the sections. */
  note?: ReactNode;
  /** The types of its fields, which are saved on their own. */
  fieldTypes: ReactNode;
}

// The page of a template: the list of its sections, the paper beside it, and Publish at the foot. What it is called and how its page looks is under Details in its menu.
export function TemplateEditor({ template, doc, turned, notes = [], library, words: loaded, specs, workspaceMargins, letterhead = null, can, switchKind, actions, note, fieldTypes }: TemplateEditorProps) {
  const { toast } = useToast();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [seen, setSeen] = useState<SeenZoom | null>(null);
  const [question, setQuestion] = useState<PublishQuestion | null>(null);
  const [checking, setChecking] = useState(false);
  const [showing, setShowing] = useState<"details" | "types" | null>(null);
  const page = useTemplatePage({ id: template.id, loaded: { name: template.name, description: template.description ?? "", category: template.category, pageSize: template.pageSize }, doc, turned });
  const { values, state, refused } = page;
  const { words, learn, need, fresh, changed, agree } = useLibraryWords({ templateId: template.id, editor, loaded, labelOf: (name) => library.find((one) => one.name === name)?.label ?? name });
  const say = (message: string) => toast(message, { key: "template-sections" });
  const putLibrary = async (name: string) => {
    const problem = await need([name]);
    const one = library.find((section) => section.name === name);
    if (problem || !one || !editor) return say(problem ?? "This section is not in the library any more.");
    const [clash] = incomingClashes(editor.getJSON() as TiptapNode, SECTION_VIEW.getState(editor.state)?.words ?? words, specs, [name]);
    if (clash) return say("“" + one.label + "” has another field named “" + clash.label + "”. Add it from the list of sections, where you can choose how both are asked.");
    const where = putLink(editor, one);
    if (where) say(where);
  };
  const publish = async (sure = false) => {
    if (checking || page.pending) return;
    setQuestion(null);
    setChecking(true);
    await fresh();
    setChecking(false);
    const news = changed();
    if (news.length > 0) return setQuestion({ about: "library", changed: news });
    page.publish(
      sure,
      (version) => toast("Version " + version + " is published. History keeps the one before."),
      (refused) => {
        if (refused.losing) setQuestion({ about: "automations", names: refused.losing });
        // Only what is under Details opens it: anything else stands beside Publish.
        else if (Object.keys(refused.fieldErrors ?? {}).some((key) => Object.hasOwn(values, key))) setShowing("details");
      },
    );
  };
  const showStray = editor && strayLinkPlace(editor.state.doc) ? () => showStrayLink(editor) : null;
  const screen = () => {
    const now = (editor?.getJSON() as TiptapNode | undefined) ?? doc;
    return { doc: now, pageSize: values.pageSize, names: new Map(specsNow(now, words, specs).map(({ key, label }) => [key, label])), showStray };
  };
  const published = can.update && !page.pending && !page.canPublish ? ((editor?.getJSON() as TiptapNode | undefined) ?? doc) : null;
  const toKnow = [state.note, published && unknownFieldsNote(published, words, specsNow(published, words, specs))].filter(Boolean).join(" ");
  const letter = pageLetterOf(editor?.state.doc.toJSON() ?? doc) ?? DEFAULT_LETTER;
  const about = [TEMPLATE_CATEGORY_LABELS[values.category] ?? values.category, PAGE_SIZE_OPTIONS.find((one) => one.value === values.pageSize)?.label, DOCUMENT_FONTS[letter.font].label + " " + letter.sizePt].join(", ");
  const entry = (label: string, what: "details" | "types", close: () => void) => (
    <button
      type="button"
      onClick={() => {
        close();
        setShowing(what);
      }}
    >
      {label}
    </button>
  );
  return (
    <>
      <UnsavedChangesGuard dirty={page.dirty} />
      <PageHead
        back="/setup/templates"
        breadcrumb={<Link href="/setup/templates">Document templates</Link>}
        title={values.name.trim() || "No name"}
        subtitle={(template.isActive ? "" : "Turned off, so it can't be picked for new documents. ") + about + ". Green words fill in from the company record."}
        actions={
          <>
            <TemplateScreenContext value={screen}>{actions}</TemplateScreenContext>
            <TemplateMoreMenu
              templateId={template.id}
              name={template.name}
              canDuplicate={can.duplicate}
              switchKind={switchKind}
              canDelete={can.delete}
              afterBin="/setup/templates"
              before={(close) => (
                <>
                  {can.update ? entry("Details", "details", close) : null}
                  {entry("Field types", "types", close)}
                </>
              )}
            />
          </>
        }
      />
      {note}
      {page.isTurned ? <TurnedNote notes={notes} /> : null}
      <RichEditor
        initialJson={doc}
        onChange={page.setText}
        onReady={setEditor}
        onSeen={setSeen}
        canEdit={can.update}
        paper={{ pageSize: values.pageSize, margins: workspaceMargins, letterhead }}
        sections={library.filter((one) => !one.stop)}
        specs={specs}
        onLibrary={(name) => void putLibrary(name)}
        onNeed={need}
        say={say}
        side={(ready) => <TemplateSections editor={ready} templateId={template.id} library={library} words={words} onNeed={need} onFresh={fresh} onWords={learn} specs={specs} canEdit={can.update} canShare={can.share} />}
      />
      {can.update ? (
        <div className="tpl-save-row tpl-lib-save stuck">
          {refused && !page.pending ? (
            <>
              <FormError state={refused} />
              {refused.fieldErrors?.contentJson && showStray ? <Button size="sm" onClick={showStray}>Show the place</Button> : null}
            </>
          ) : (
            <p className="tpl-status" role="status">{saveStatusText({ pending: page.pending || checking, unpublished: page.canPublish, version: page.version, empty: published !== null && !hasWords(published), note: toKnow || undefined })}</p>
          )}
          <SectionsSwitch editor={editor} />
          <ZoomControl seen={seen} />
          <Button variant="primary" disabled={page.pending || checking || !page.canPublish} onClick={() => void publish()}>Publish</Button>
        </div>
      ) : (
        <div className="tpl-zoom-row">
          <SectionsSwitch editor={editor} />
          <ZoomControl seen={seen} />
        </div>
      )}
      <PublishQuestions
        question={question}
        pending={page.pending || checking}
        onYes={() => {
          // Those words were just shown. Anything newer is asked about again.
          if (question?.about === "library") agree();
          void publish(question?.about === "automations");
        }}
        onNo={() => setQuestion(null)}
      />
      {showing === "details" && editor ? <TemplateDetailsDialog editor={editor} values={values} workspaceMargins={workspaceMargins} errors={refused?.fieldErrors ?? {}} onChange={page.set} onClose={() => setShowing(null)} /> : null}
      <Dialog open={showing === "types"} onClose={() => setShowing(null)} label="Field types">
        {fieldTypes}
      </Dialog>
    </>
  );
}
