"use client";

import { closeHistory } from "@tiptap/pm/history";
import { TextSelection, type Transaction } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { useEffect, useMemo, useRef } from "react";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { useToast } from "@/components/ui/useToast";
import { countNoun } from "@/lib/labels/count-noun";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { addLiveSections } from "@/lib/live-doc/sections/add-live-sections";
import { liveSectionRows } from "@/lib/live-doc/sections/live-section-rows";
import { moveLiveSection } from "@/lib/live-doc/sections/move-live-section";
import { removeLiveSections } from "@/lib/live-doc/sections/remove-live-sections";
import { rowOfSection } from "@/lib/live-doc/sections/row-of-section";
import { sectionGroups } from "@/lib/live-doc/sections/section-groups";
import { switchLiveSection } from "@/lib/live-doc/sections/switch-live-section";
import { textSectionAttrs } from "@/lib/live-doc/text-section-attrs";

const KEY = "live-document";

export interface DeskSectionsOptions {
  editor: Editor | null;
  live: LiveDocument;
  /** Puts another document in the editor as one step. */
  put: (next: LiveDocument, mark?: (tr: Transaction) => void) => void;
  /** Decides the sections with a rule again. */
  decide: (next: LiveDocument) => LiveDocument;
  held?: ReadonlySet<string>;
}

// The list of sections of a live document: its rows, which one is chosen or under the mouse (the paper marks the same), and every change made from it. Each change is one step for Undo; one that brings or
// takes something away says so, with an Undo that takes back that change and no other.
export function useDeskSections({ editor, live, put, decide, held }: DeskSectionsOptions) {
  const { toast } = useToast();
  // How often somebody changed the document: Undo in a message is for the last change only.
  const steps = useRef(0);
  useEffect(() => {
    const count = ({ transaction }: { transaction: Transaction }) => void (transaction.docChanged && transaction.getMeta("liveRead") !== true && steps.current++);
    editor?.on("transaction", count);
    return () => void editor?.off("transaction", count);
  }, [editor]);
  const say = (message: string) => toast(message, { key: KEY });
  const done = (message: string) => {
    const at = steps.current;
    const onClick = () => {
      if (steps.current === at) editor?.commands.undo();
      else say("Something else was changed since. Press Undo above the paper until this is back.");
    };
    toast(message, { key: KEY, action: { label: "Undo", onClick } });
  };
  const now = () => readLiveEditor(editor!.state.doc);
  const view = (editor && SECTION_VIEW.getState(editor.state)) || null;
  // One step of its own. chosen: what is chosen after it; left out, what was.
  const step = (next: LiveDocument, chosen = view?.chosen ?? null) => put(next, (tr) => closeHistory(tr).setMeta(SECTION_VIEW, { chosen }));

  const choose = (id: string | null) => {
    if (!editor) return;
    const { tr, doc } = editor.state;
    const before = now();
    const piece = pieceRanges(doc).find(({ attrs }) => attrs && rowOfSection(before.state, textSectionAttrs(before.doc), attrs.id) === id);
    if (piece) tr.setSelection(TextSelection.near(tr.doc.resolve(piece.from + 1)));
    editor.view.dispatch(tr.setMeta(SECTION_VIEW, { chosen: id }).setMeta("addToHistory", false));
  };
  const markHot = (hot: string | null) => {
    if (editor && view?.hot !== hot) editor.view.dispatch(editor.state.tr.setMeta(SECTION_VIEW, { hot }).setMeta("addToHistory", false));
  };
  const switchSection = (id: string, on: boolean) => {
    if (!editor) return;
    const before = now();
    const next = switchLiveSection(before, id, on, held);
    if (next === before) return say("A document needs at least one section, so the last one stays.");
    // What is switched off leaves the paper, also when it was chosen.
    step(next, !on && view?.chosen === id ? null : undefined);
  };
  const move = (id: string, index: number) => {
    if (!editor) return;
    const before = now();
    const next = moveLiveSection(before, id, index);
    if (next !== before) step(next);
  };
  const remove = (id: string, name: string) => {
    if (!editor) return;
    const before = now();
    const next = removeLiveSections(before, sectionGroups(before.state, textSectionAttrs(before.doc)).find(([first]) => first === id) ?? []);
    if (!next.doc.content?.length) return say("A document needs at least one section, so the last one stays.");
    step(next);
    done(name + " removed.");
  };
  // Puts sections the server made for this document in it (pieces), in this order.
  const join = (pieces: readonly LiveDocument[], order: readonly string[]) => {
    if (!editor) return;
    const all = pieces.reduce((live, piece) => addLiveSections(live, piece, order), now());
    step(decide(all));
  };
  // Says that these stand in the document now, and shows the first.
  const added = (ids: readonly string[]) => {
    if (ids[0]) choose(ids[0]);
    done(ids.length === 1 ? "Section added." : countNoun(ids.length, "section") + " added.");
  };
  return { rows: useMemo(() => liveSectionRows(live), [live]), chosen: view?.chosen ?? null, hot: view?.hot ?? null, choose, markHot, switchSection, move, remove, join, added };
}

export type DeskSections = ReturnType<typeof useDeskSections>;
