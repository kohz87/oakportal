"use client";

import type { Node as ProseNode } from "@tiptap/pm/model";
import { useEffect, useMemo, useRef, useState } from "react";
import { readLiveEditor } from "@/components/editor/read-live-editor";
import { UnsavedChangesGuard, useToast } from "@/components/ui";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { baseSectionIds } from "@/lib/live-doc/sections/base-section-ids";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import type { Paper } from "@/lib/templates/margins/paper";
import type { Party } from "@/lib/templates/party/party-types";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import type { SignedSection } from "@/server/generation/live/sections/signed-section";
import { LiveDesk } from "../../../../_live/_components/LiveDesk";
import type { DeskAsks } from "../../../../_live/_lib/desk-types";
import { useLiveDesk } from "../../../../_live/_lib/use-live-desk";
import { EditorSaveBar } from "../../_components/EditorSaveBar";
import { pickLiveAnswerAction } from "../actions/pick-live-answer-action";
import { pickLivePeopleAction } from "../actions/pick-live-people-action";
import { pickLiveSectionsAction } from "../actions/pick-live-sections-action";
import { saveLiveDocumentAction } from "../actions/save-live-document-action";

export interface LiveEditorProps {
  documentId: string;
  revision: number;
  /** The number of the version that is open. */
  number: number;
  live: LiveDocument;
  /** The text shows a mistake of an old template mended, which is not saved yet (repair-old-conversion.ts). */
  repaired?: boolean;
  /** What its text says that keeps it from being finalised, in words. */
  stops?: readonly string[];
  /** The document as it was made, to mark what was rewritten; null when that is not known. */
  made: LiveDocument | null;
  /** The page it prints on. */
  paper: Paper;
  source: CompanySource | null;
  /** Whom the company lists today for each of the document's lists of people. */
  lists?: Readonly<Record<string, readonly Party[]>>;
  /** Everybody on the company's record, for Add person. */
  everyone?: readonly Party[] | null;
  /** The names of the people who set the values and of this person, by user id. */
  names: Readonly<Record<string, string>>;
  userId: string | null;
  /** The sections that were added to it before, as the server made them. */
  added?: readonly SignedSection[];
}

// The screen of a draft whose fields and sections still work: the document at the left, its questions at the right (LiveDesk), and Save. Nothing is stored before Save.
export function LiveEditor({ documentId, revision, number, live: opened, repaired = false, stops = [], made, paper, source, lists = {}, everyone, names, userId, added = [] }: LiveEditorProps) {
  const { toast } = useToast();
  const [saved, setSaved] = useState<{ doc: ProseNode | null; revision: number; number: number }>({ doc: null, revision, number });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const asks = useMemo<DeskAsks>(
    () => ({
      reader: { answer: (key, answer) => pickLiveAnswerAction({ documentId, key, answer }), person: (list, person) => pickLivePeopleAction({ documentId, list, person }) },
      source,
      names,
    }),
    [documentId, source, names],
  );
  const read = useMemo(() => (saved.doc ? readLiveEditor(saved.doc) : opened), [saved.doc, opened]);
  const desk = useLiveDesk({ live: opened, made, read, userId, reader: asks.reader });
  const { editor, doc } = desk;
  // The text as the editor first had it counts as saved.
  useEffect(() => {
    if (editor) setSaved((now) => (now.doc ? now : { ...now, doc: editor.state.doc }));
  }, [editor]);
  // Every added section this page knows, by the ids in it: also one that was taken out, which Undo may bring back.
  const known = useRef<readonly { ids: string[]; signed: SignedSection }[] | null>(null);
  const pieces = () => (known.current ??= added.map((signed) => ({ ids: baseSectionIds((JSON.parse(signed.json) as LiveDocument).state), signed })));
  const addSections = async (wanted: AddedSection[], order: string[]): Promise<string | null> => {
    const result = await pickLiveSectionsAction({ documentId, added: wanted }).catch(() => null);
    if (!result?.ok) return result?.error ?? "Oakportal could not be reached. Check your connection and try again.";
    const piece = JSON.parse(result.section.json) as LiveDocument;
    known.current = [...pieces(), { ids: baseSectionIds(piece.state), signed: result.section }];
    desk.sections.join([piece], order);
    return null;
  };
  const [mended, setMended] = useState(repaired);
  const dirty = doc !== null && saved.doc !== null && (mended || !doc.eq(saved.doc));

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
    // The ones the stored document does not have yet.
    const had = new Set(baseSectionIds(read.state));
    const has = new Set(baseSectionIds(values));
    const sections = pieces().filter(({ ids }) => ids.some((id) => has.has(id) && !had.has(id))).map(({ signed }) => signed);
    const result = await saveLiveDocumentAction({ documentId, revision: saved.revision, json: JSON.stringify({ doc: text, state: values }), sections }).catch(() => null);
    setSaving(false);
    if (!result?.ok) {
      setError(result?.error ?? "Oakportal could not be reached. Your changes are still here. Check your connection and save again.");
      return null;
    }
    setMended(false);
    setSaved({ doc: sent, revision: result.revision, number: result.number });
    toast("Saved as version " + result.number + ". Word and PDF are made from it.", { key: "live-document" });
    return sent;
  };
  // For whoever goes on from here (History, Finalise, another document): true once everything on screen is saved.
  const saveFirst = async () => {
    const kept = await save();
    if (!kept || !editor) return false;
    if (kept.eq(editor.state.doc)) return true;
    toast("You typed more while the text was saving. Try again to save that too.", { key: "live-document" });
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

  return (
    <div className="tpl-editor">
      <UnsavedChangesGuard dirty={dirty} saveFirst={saveFirst} />
      {mended ? (
        <div className="li boxed billing-banner" role="status">
          <span className="a">
            <span>The template of this draft came from Word with a mistake in how it printed dates or resolutions. This page shows them put right. Read them, then save.</span>
          </span>
        </div>
      ) : null}
      <LiveDesk desk={desk} asks={asks} made={made} paper={paper} lists={lists} everyone={everyone} onAdd={addSections} stopped={mended || stops.length > 0} />
      <EditorSaveBar
        error={
          error ? (
            <p className="form-error full" role="alert">
              {error}
            </p>
          ) : null
        }
        dirty={dirty}
        pending={saving}
        onSave={() => void save()}
        label="Save"
        saveFirst={saveFirst}
        status={saving ? "Saving..." : dirty ? "Not saved yet." : "Saved as version " + saved.number + "."}
        disabled={!dirty}
      />
    </div>
  );
}
