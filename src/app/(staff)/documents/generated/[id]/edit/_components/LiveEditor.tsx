"use client";

import { NodeSelection, type Transaction } from "@tiptap/pm/state";
import type { Node as ProseNode } from "@tiptap/pm/model";
import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { nextBlankPos } from "@/components/editor/next-blank-pos";
import { putLiveDocument } from "@/components/editor/put-live-document";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { SideBySide } from "@/components/editor/SideBySide";
import { writeOwnText } from "@/components/editor/write-own-text";
import { useDismiss } from "@/components/shell/useDismiss";
import { UnsavedChangesGuard, useToast } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { dropOtherYearFees } from "@/lib/live-doc/drop-other-year-fees";
import { findBlanks } from "@/lib/live-doc/find-blanks";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { liveQuestions } from "@/lib/live-doc/live-questions";
import { liveSectionNodes } from "@/lib/live-doc/live-section-nodes";
import type { LiveState } from "@/lib/live-doc/live-state-schema";
import { readLiveField } from "@/lib/live-doc/read-live-field";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { listRefs } from "@/lib/templates/sections/list-refs";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { EditorSaveBar } from "../../_components/EditorSaveBar";
import { saveLiveDocumentAction } from "../actions/save-live-document-action";
import { countFieldPlaces } from "../_lib/count-field-places";
import { movedSectionsText } from "../_lib/moved-sections-text";
import { setLiveValues, type LiveValues } from "../_lib/set-live-values";
import { BlankStepper } from "./BlankStepper";
import { FieldPopover } from "./FieldPopover";
import { LiveQuestions } from "./LiveQuestions";
import { SectionTicks } from "./SectionTicks";

export interface LiveEditorProps {
  documentId: string;
  revision: number;
  /** The number of the version that is open. */
  number: number;
  live: LiveDocument;
  /** The document as it was made, to mark what was rewritten; null when that is not known. */
  made: LiveDocument | null;
  source: CompanySource | null;
  /** The names of the people who set the values and of this person, by user id. */
  names: Readonly<Record<string, string>>;
  userId: string | null;
}

// The screen of a draft whose fields and sections still work: ticks and questions at the left, the document at the right. Every change here is
// one step of the text editor, so Undo takes back a value or a tick like any typing, and nothing is stored before Save.
export function LiveEditor({ documentId, revision, number, live: opened, made, source, names, userId }: LiveEditorProps) {
  const { toast } = useToast();
  const [saved, setSaved] = useState<{ doc: ProseNode | null; revision: number; number: number }>({ doc: null, revision, number });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [popAt, setPopAt] = useState<number | null>(null);
  const popBox = useRef<HTMLDivElement>(null);
  // The answer being typed at the left: its letters are one step for Undo, and its rule message goes back to before the first one.
  const typing = useRef<{ key: string; doc: ProseNode; before: LiveState; step: object } | null>(null);

  // Made once: a new list of extensions at each render would set the whole editor up again at each letter.
  const [options] = useState(() => ({
    extensions: buildEditorExtensions({ live: { made, onField: setPopAt } }),
    content: { ...opened.doc, attrs: { live: opened.state } },
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
  }));
  const editor = useEditor({
    ...options,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onCreate: ({ editor: ready }) => setSaved((now) => ({ ...now, doc: ready.state.doc })),
  });
  const doc = editor?.state.doc ?? null;
  const live = useMemo(() => (doc ? readLiveEditor(doc) : opened), [doc, opened]);
  const { state } = live;
  const shown = useMemo(() => {
    const sections = liveSectionNodes(live).map((node) => node.attrs);
    return { sections, questions: liveQuestions(live), blanks: findBlanks(live).length, deadRefs: listRefs(live.doc).filter((id) => !state.sections[id]?.on).length };
  }, [live, state]);
  const dirty = doc !== null && saved.doc !== null && !doc.eq(saved.doc);

  const popField = popAt === null ? null : doc?.nodeAt(popAt);
  const popAttrs = popField?.type.name === "oakField" ? (popField.attrs as FieldAttrs) : null;
  const closePop = () => {
    // Back to the text for the keyboard; a click elsewhere then moves on to what was clicked.
    if (popBox.current?.contains(document.activeElement)) editor?.view.focus();
    setPopAt(null);
  };
  useDismiss(popBox, popAttrs !== null, closePop);

  const put = (wanted: LiveDocument, mark?: (tr: Transaction) => void) => {
    if (!editor) return;
    // Another financial year never keeps the directors' fees read for the saved one: they are a marked blank.
    const next = dropOtherYearFees(saved.doc ? readLiveEditor(saved.doc) : opened, wanted);
    const tr = putLiveDocument(editor.state, next === wanted ? next : applyLiveRules(next).live);
    mark?.(tr);
    editor.view.dispatch(tr);
  };
  // Returns true when a rule switched a section, which then has its own message.
  const change = (values: LiveValues, person: FieldAttrs["person"] = null): boolean => {
    if (!editor) return false;
    const now = readLiveEditor(editor.state.doc);
    const key = Object.keys(values).join();
    const going = typing.current?.key === key && typing.current.doc === editor.state.doc ? typing.current : null;
    const { step, before } = going ?? { step: {}, before: now.state };
    const { live: next, moved } = applyLiveRules({ doc: now.doc, state: setLiveValues(now.state, values, person, userId) });
    // The editor's history joins the changes of one composition into one step.
    put(next, (tr) => tr.setMeta("composition", step));
    typing.current = { key, doc: editor.state.doc, before, step };
    if (moved.length === 0) return false;
    const undo = () => {
      const latest = readLiveEditor(editor.state.doc);
      const fields = { ...latest.state.fields };
      for (const name of Object.keys(values)) if (Object.hasOwn(before.fields, name)) fields[name] = before.fields[name]!;
      put(applyLiveRules({ doc: latest.doc, state: { ...latest.state, fields } }).live);
    };
    toast(movedSectionsText(moved), { key: "live-document", action: { label: "Undo", onClick: undo } });
    return true;
  };
  const tick = (id: string, on: boolean) => {
    if (!editor) return;
    const now = readLiveEditor(editor.state.doc);
    const next = toggleSection(now, id, on, "person");
    if (next === now) return toast("A document needs at least one section, so the last one stays.", { key: "live-document" });
    put(next);
    const title = "“" + sectionLabel(shown.sections.find((one) => one.id === id)!.title) + "”";
    toast(on ? title + " is back, with any edits it had. Numbers updated." : title + " is off. Its text and edits are kept.", { key: "live-document" });
  };
  const nextBlank = () => {
    const pos = editor && nextBlankPos(editor.state);
    if (!editor || pos === null) return;
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
    (editor.view.nodeDOM(pos) as Element | null)?.scrollIntoView({ block: "center" });
    setPopAt(pos);
  };

  // Gives the text that was saved, or null when nothing was. Whoever asks while a save is running waits for that one.
  const running = useRef<Promise<ProseNode | null> | null>(null);
  const save = () =>
    (running.current ??= store().finally(() => {
      running.current = null;
    }));
  const store = async (): Promise<ProseNode | null> => {
    if (!editor || !dirty) return null;
    const sent = editor.state.doc;
    setSaving(true);
    setError(null);
    const { doc: text, state: values } = readLiveEditor(sent);
    const result = await saveLiveDocumentAction({ documentId, revision: saved.revision, json: JSON.stringify({ doc: text, state: values }) }).catch(() => null);
    setSaving(false);
    if (!result?.ok) {
      setError(result?.error ?? "Oakportal could not be reached. Your changes are still here. Check your connection and save again.");
      return null;
    }
    setSaved({ doc: sent, revision: result.revision, number: result.number });
    toast("Saved as version " + result.number + ". Word and PDF are made from it.", { key: "live-document" });
    return sent;
  };
  // For History: true once everything on screen is saved.
  const saveFirst = async () => {
    const kept = await save();
    if (!kept || !editor) return false;
    if (kept.eq(editor.state.doc)) return true;
    toast("You typed more while the text was saving. Open History again to save that too.", { key: "live-document" });
    return false;
  };
  const saveNow = useRef(save);
  useEffect(() => {
    saveNow.current = save;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "s") return;
      event.preventDefault();
      void saveNow.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const places = popAttrs ? countFieldPlaces(live.doc, popAttrs) : 0;
  return (
    <div className="tpl-editor">
      <UnsavedChangesGuard dirty={dirty} saveFirst={saveFirst} />
      <SideBySide
        labels={{ side: "Questions", text: "Document" }}
        side={
          <>
            <SectionTicks sections={shown.sections} state={state} onTick={tick} />
            <LiveQuestions documentId={documentId} state={state} questions={shown.questions} source={source} names={names} onChange={change} />
          </>
        }
      >
        <div className="tpl-editor">
          <EditorToolbar editor={editor} documentMode />
          <BlankStepper blanks={shown.blanks} deadRefs={shown.deadRefs} onNext={nextBlank} />
          <div className="tpl-paper live-paper">
            <EditorContent editor={editor} />
          </div>
        </div>
      </SideBySide>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <EditorSaveBar
        dirty={dirty}
        pending={saving}
        onSave={() => void save()}
        label="Save document"
        status={saving ? "Saving..." : dirty ? "Not saved yet." : "Saved as version " + saved.number + "."}
        disabled={!dirty}
      />
      {popAttrs && editor ? (
        <FieldPopover
          key={popAt}
          boxRef={popBox}
          documentId={documentId}
          state={state}
          attrs={popAttrs}
          places={places}
          source={source}
          names={names}
          anchor={() => editor.view.nodeDOM(popAt!) as Element | null}
          onChange={(values) => {
            closePop();
            if (Object.keys(values).length === 0 || change(values, popAttrs.person)) return;
            toast(values[popAttrs.key]?.value.trim() === "" ? "Now blank, and marked in the text." : "Changed in " + countNoun(places, "place") + ". Your wording is untouched.", { key: "live-document" });
          }}
          onOwnText={(text) => {
            const tr = writeOwnText(editor.state, popAt!, text);
            closePop();
            if (!tr) return;
            editor.view.dispatch(tr);
            toast("Your own text now. It no longer follows “" + (readLiveField(state, popAttrs)?.label ?? popAttrs.key) + "”.", { key: "live-document" });
          }}
        />
      ) : null}
    </div>
  );
}
