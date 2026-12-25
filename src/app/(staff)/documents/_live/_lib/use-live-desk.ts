"use client";

import { NodeSelection, EditorState, type Transaction } from "@tiptap/pm/state";
import { useEditor } from "@tiptap/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildEditorExtensions } from "@/components/editor/editor-extensions";
import { fieldPlace } from "@/components/editor/field-place";
import { LIVE_PLACE } from "@/components/editor/live-place";
import { nextBlankPos } from "@/components/editor/next-blank-pos";
import { putLiveDocument } from "@/components/editor/put-live-document";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { useToast } from "@/components/ui/useToast";
import { applyLiveRules } from "@/lib/live-doc/apply-live-rules";
import { chosenSections } from "@/lib/live-doc/chosen-sections";
import { dropOtherYearFees } from "@/lib/live-doc/drop-other-year-fees";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import type { LivePerson, LiveState } from "@/lib/live-doc/live-state-schema";
import { addPerson } from "@/lib/live-doc/people/add-person";
import { personRecordKey } from "@/lib/live-doc/people/person-record-key";
import { removePerson } from "@/lib/live-doc/people/remove-person";
import { replacePerson } from "@/lib/live-doc/people/replace-person";
import { textSectionIds } from "@/lib/live-doc/text-section-ids";
import { toggleSection } from "@/lib/live-doc/toggle-section";
import { letterRule } from "@/lib/templates/letter/letter-rule";
import type { FieldAttrs } from "@/lib/templates/sections/oak-node-schemas";
import { sectionLabel } from "@/lib/templates/sections/section-label";
import { newSignatureId } from "@/lib/templates/signatures/new-signature-id";
import type { DeskReader } from "./desk-types";
import { movedSectionsText } from "./moved-sections-text";
import { scrollToPlace } from "./scroll-to-place";
import { setLiveValues, type LiveValues } from "./set-live-values";

export interface LiveDeskOptions {
  /** The document to start from. Another one needs another desk (a key). */
  live: LiveDocument;
  /** The document as it was made, to mark what was rewritten; null when that is not known. */
  made: LiveDocument | null;
  /** The document its records were read for: another financial year than its has no directors' fees. */
  read: LiveDocument;
  userId: string | null;
  reader: DeskReader;
  /** Sections decided by a value that is hidden here, which only the server can switch. */
  held?: ReadonlySet<string>;
  /** Looks over changed values before they are put in the document. */
  settle?: (state: LiveState, values: LiveValues) => LiveValues;
  /** Somebody changed the text or a value: what the values were, and the document now. */
  onChange?: (before: LiveState, after: LiveDocument) => void;
}

// The editor of a live document, whoever made the page round it: its text, its values, and every way to change them. Each change is one step of the text
// editor, so Undo takes back a value or a switch like any typing. It stores nothing.
export function useLiveDesk({ live: opened, made, read, userId, reader, held, settle, onChange }: LiveDeskOptions) {
  const { toast } = useToast();
  const [popAt, setPopAt] = useState<number | null>(null);
  const [picking, setPicking] = useState<string | null>(null);
  // The answer being typed in a box: its letters are one step for Undo, and its rule message goes back to before the first one.
  const typing = useRef<{ key: string; doc: EditorState["doc"]; before: LiveState; step: object } | null>(null);
  // Made once: a new list of extensions at each render would set the whole editor up again at each letter.
  const [options] = useState(() => ({
    extensions: buildEditorExtensions({ live: { made, onField: setPopAt }, follows: letterRule(opened.doc, opened) === "now" }),
    content: { ...opened.doc, attrs: { ...opened.doc.attrs, live: opened.state } },
    editorProps: { attributes: { class: "tpl-page-text", "aria-label": "Document text" } },
  }));
  const editor = useEditor({
    ...options,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    onUpdate: ({ editor: now, transaction }) => {
      if (transaction.getMeta("liveRead") !== true) onChange?.(transaction.before.attrs.live as LiveState, readLiveEditor(now.state.doc));
    },
  });
  const doc = editor?.state.doc ?? null;
  const live = useMemo(() => (doc ? readLiveEditor(doc) : opened), [doc, opened]);
  const decide = (next: LiveDocument) => applyLiveRules(next, held);

  const put = (wanted: LiveDocument, mark?: (tr: Transaction) => void) => {
    if (!editor) return;
    // Another financial year never keeps the directors' fees read for this one: they are a marked blank.
    const next = dropOtherYearFees(read, wanted);
    const tr = putLiveDocument(editor.state, next === wanted ? next : decide(next).live);
    mark?.(tr);
    editor.view.dispatch(tr);
  };
  // Returns true when a rule switched a section, which then has its own message.
  const change = (given: LiveValues, person: FieldAttrs["person"] = null, another = false): boolean => {
    if (!editor) return false;
    const now = readLiveEditor(editor.state.doc);
    const values = settle && !person ? settle(now.state, given) : given;
    const key = Object.keys(values).join() + (person?.key ?? "");
    const going = typing.current?.key === key && typing.current.doc === editor.state.doc ? typing.current : null;
    const { step, before } = going ?? { step: {}, before: now.state };
    const typed = setLiveValues(now.state, values, person, userId);
    const { live: next, moved } = decide({ doc: now.doc, state: another && person ? replacePerson(typed, person, newSignatureId()) : typed });
    // The editor's history joins the changes of one composition into one step.
    put(next, (tr) => tr.setMeta("composition", step));
    typing.current = { key, doc: editor.state.doc, before, step };
    if (moved.length === 0) return false;
    const undo = () => {
      const latest = readLiveEditor(editor.state.doc);
      const fields = { ...latest.state.fields };
      for (const name of Object.keys(values)) if (Object.hasOwn(before.fields, name)) fields[name] = before.fields[name]!;
      put(decide({ doc: latest.doc, state: { ...latest.state, fields } }).live);
    };
    toast(movedSectionsText(moved), { key: "live-document", action: { label: "Undo", onClick: undo } });
    return true;
  };
  const switchSection = (id: string, on: boolean) => {
    if (!editor) return;
    const now = readLiveEditor(editor.state.doc);
    const next = toggleSection(now, id, on, "person");
    if (next === now) return toast("A document needs at least one section, so the last one stays.", { key: "live-document" });
    put(next);
    const title = "“" + sectionLabel(chosenSections(live).find(({ attrs }) => attrs.id === id)!.attrs.title) + "”";
    toast(on ? title + " is back, with any edits it had. Numbers updated." : title + " is off. Its text and edits are kept.", { key: "live-document" });
  };
  const setPerson = async (list: string, key: string, name: string, on: boolean) => {
    if (!editor) return;
    const isTheirs = (one: LivePerson) => personRecordKey(one.key) === key;
    let now = readLiveEditor(editor.state.doc);
    let adding = (now.state.removedPeople[list] ?? []).filter(isTheirs);
    const back = adding.length > 0;
    if (on && !back) {
      setPicking(key);
      const result = await reader.person(list, key).catch(() => null);
      setPicking(null);
      if (!result?.ok) return toast(result?.error ?? "Oakportal could not be reached. Check your connection and try again.", { key: "live-document" });
      adding = result.people.map((person) => ({ ...person, parked: {} }));
      // The page may be gone, or more may have been typed meanwhile.
      if (editor.isDestroyed) return;
      now = readLiveEditor(editor.state.doc);
    }
    const next = on
      ? adding.reduce((live, { key: added, idKey, fields }) => addPerson(live, list, { key: added, idKey, fields }), now)
      : (now.state.people[list] ?? []).filter(isTheirs).reduce((live, person) => removePerson(live, list, person.key), now);
    if (!next.doc.content?.length) return toast("A document needs some text, so the last one stays.", { key: "live-document" });
    put(next);
    toast(on ? name + (back ? " is back, with any edits their part had." : " is added.") : name + " is taken out. Their text and edits are kept.", { key: "live-document" });
  };
  // Shows the document as it was read again: no step for Undo, and nobody's change. Undo cannot cross other sections or people than it knows, so then it starts anew.
  const showRead = (next: LiveDocument) => {
    if (!editor) return;
    const tr = putLiveDocument(editor.state, next, true).setMeta("addToHistory", false).setMeta("liveRead", true);
    const same = textSectionIds(editor.state.doc.attrs.live as LiveState).join() === textSectionIds(next.state).join();
    if (same) return editor.view.dispatch(tr);
    editor.view.updateState(EditorState.create({ doc: tr.doc, selection: tr.selection, plugins: editor.state.plugins }));
    editor.view.dispatch(editor.state.tr.setMeta("addToHistory", false).setMeta("liveRead", true));
  };

  const markPlace = (key: string | null) => {
    if (!editor || editor.isDestroyed || LIVE_PLACE.getState(editor.state)?.key === key) return;
    editor.view.dispatch(editor.state.tr.setMeta(LIVE_PLACE, key).setMeta("addToHistory", false));
  };
  const placeAt = (key: string): number | null => (editor && !editor.isDestroyed ? fieldPlace(editor.state.doc, key) : null);
  const placeOf = (key: string): Element | null => {
    const pos = placeAt(key);
    return pos === null ? null : (editor!.view.nodeDOM(pos) as Element | null);
  };
  // Chooses a field in the text, brings it into view and opens its box there when asked.
  const goTo = (pos: number, open: boolean) => {
    if (!editor) return;
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, pos)));
    scrollToPlace(editor.view.nodeDOM(pos) as Element | null);
    if (open) setPopAt(pos);
    else editor.view.focus();
  };
  // Opens the next blank; false when there is none after the cursor (around: starting again at the top).
  const nextBlank = (around: boolean): boolean => {
    const pos = editor && nextBlankPos(editor.state, around);
    if (pos === null) return false;
    goTo(pos, true);
    return true;
  };

  // The page a document is read again for asks this desk, whichever render it is at.
  const showLatest = useRef(showRead);
  useEffect(() => {
    showLatest.current = showRead;
  });
  return { editor, doc, live, popAt, setPopAt, picking, change, switchSection, setPerson, showLatest, markPlace, placeAt, placeOf, goTo, nextBlank };
}

export type LiveDeskState = ReturnType<typeof useLiveDesk>;
