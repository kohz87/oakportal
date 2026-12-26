"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Transaction } from "@tiptap/pm/state";
import { isHistoryTransaction } from "@tiptap/pm/history";
import type { Editor } from "@tiptap/react";
import { changeSection } from "@/components/editor/change-section";
import { chooseSection } from "@/components/editor/choose-section";
import { insertSections } from "@/components/editor/insert-sections";
import { moveSection } from "@/components/editor/move-section";
import { removeSection } from "@/components/editor/remove-section";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { selectedAgreement } from "@/components/editor/selected-agreement";
import { selectedSignature } from "@/components/editor/selected-signature";
import { writeSection } from "@/components/editor/write-section";
import { pieceRanges } from "@/components/editor/piece-ranges";
import { AddSectionDialog } from "@/components/sections/AddSectionDialog";
import { SectionRows } from "@/components/sections/SectionRows";
import { Card } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { countNoun } from "@/lib/labels/count-noun";
import { librarySectionNode } from "@/lib/templates/library/library-section-node";
import { writtenSection } from "@/lib/templates/library/written-section";
import { ownCopyOf } from "@/lib/templates/library/own-copy-of";
import { sectionShareProblem } from "@/lib/templates/library/section-share-problem";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { splitSection } from "../_lib/split-section";
import { templateRows, type TemplateRow } from "../_lib/template-rows";
import { useSectionSteps } from "../_lib/use-section-steps";
import { shareSectionAction } from "../actions/share-section-action";
import { AgreementSettings } from "./AgreementSettings";
import { SectionSettingsDialog } from "./SectionSettingsDialog";
import { SignatureSettings } from "./SignatureSettings";
import { SplitByHeadings } from "./SplitByHeadings";

export interface TemplateSectionsProps {
  editor: Editor;
  templateId: string;
  library: readonly LibrarySection[];
  words: ReadonlyMap<string, TiptapNode>;
  /** Gets the wording of these before they go in; answers why it could not. */
  onNeed: (names: string[]) => Promise<string | null>;
  /** Reads again the wording the library has now. */
  onFresh: () => Promise<ReadonlyMap<string, TiptapNode>>;
  /** Wording the page has got to know by itself. */
  onWords: (words: Record<string, TiptapNode>) => void;
  specs: readonly FieldSpec[];
  canEdit: boolean;
  /** Whether they may put a section in the library. */
  canShare: boolean;
}

// The left side of a template's page: its sections, with everything that can be done with one. All of it is a change of the text in the editor, so Undo takes it back and Publish keeps it.
export function TemplateSections({ editor, templateId, library, words, onNeed, onFresh, onWords, specs, canEdit, canShare }: TemplateSectionsProps) {
  const { run, say, done } = useSectionSteps(editor);
  // The section that is on its way to the library or gets its own words: one at a time.
  const working = useRef(false);
  const [sharing, setSharing] = useState<string | null>(null);
  const [adding, setAdding] = useState<number | null>(null);
  const [settings, setSettings] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  // The section somebody just chose in the list. It is brought into sight once the list is drawn again: on a phone that stands above the paper, and moves it.
  const [sought, setSought] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (sought) editor.view.dom.querySelector(".tpl-sec-on")?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [editor, sought]);
  const { chosen = null, hot = null } = SECTION_VIEW.getState(editor.state) ?? {};
  const rows = templateRows(editor.state, library);
  // Their settings are only for who may change the template.
  const signature = canEdit ? selectedSignature(editor.state) : null;
  const agreement = canEdit ? selectedAgreement(editor.state) : null;
  useEffect(() => {
    let count = 0;
    // The second word in a row is said again too: a no-break space makes it another text.
    const hear = ({ transaction }: { transaction: Transaction }) => {
      if (transaction.docChanged && isHistoryTransaction(transaction)) setSaid(((transaction.getMeta("history$") as { redo?: boolean } | undefined)?.redo ? "Done again." : "Undone.") + "\u00a0".repeat(count++ % 2));
    };
    editor.on("transaction", hear);
    return () => void editor.off("transaction", hear);
  }, [editor]);
  // Whether a section still holds what it did when it was pressed.
  const textOf = (id: string) => {
    const piece = pieceRanges(editor.state.doc).find((one) => one.attrs?.id === id);
    return piece ? editor.state.doc.nodeAt(piece.from)!.content : null;
  };
  const alone = async (work: () => Promise<void>) => {
    if (working.current) return;
    working.current = true;
    await work().finally(() => void (working.current = false));
  };
  const choose = (id: string | null) => {
    run(chooseSection(editor.state, id));
    setSought(id === null ? null : { id });
  };
  const own = (row: TemplateRow) => alone(async () => {
    const before = textOf(row.id);
    const now = await onFresh();
    if (!before || !textOf(row.id)?.eq(before)) return say(row.name + " was changed meanwhile, so it was left as it is.");
    if (run(writeSection(editor.state, row.id, ownCopyOf(row.node.content ?? [], now)))) done("This template has its own copy now.");
    else say("The words of " + row.name + " are not in the library any more, so there is nothing to copy.");
  });
  const headingOf = (name: string) => library.find((one) => one.name === name)?.heading ?? null;
  const share = (row: TemplateRow) => alone(async () => {
    const problem = sectionShareProblem(row.node.content ?? [], headingOf);
    if (problem) return say(problem + ".");
    const before = textOf(row.id);
    const { use, numberStop, posts, ...attrs } = row.attrs;
    const section = { type: row.node.type, attrs: { ...attrs, use, ...(numberStop ? { numberStop } : {}), ...(posts ? { posts } : {}) }, content: row.node.content };
    // The editor's attributes are objects without a prototype, which the server refuses: as text and back they are plain.
    setSharing(row.id);
    const result = await shareSectionAction(templateId, JSON.parse(JSON.stringify(section))).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    setSharing(null);
    if (!result.ok) return say(result.error);
    onWords({ [result.name]: result.wording });
    if (!before || !textOf(row.id)?.eq(before)) return say(row.name + " is in the library as it was when you pressed. You changed it since, so this template keeps its own words.");
    if (run(writeSection(editor.state, row.id, result.content))) done(row.name + " is in the library. Undo gives this template its own copy back; the section stays in the library.");
  });
  const remove = (row: TemplateRow) => {
    const pointing = listRefs(editor.getJSON() as TiptapNode).filter((id) => id === row.id).length;
    if (!run(removeSection(editor.state, row.id))) return;
    done(row.name + " removed." + (pointing > 0 ? " " + countNoun(pointing, "reference") + " to it " + (pointing === 1 ? "is" : "are") + " marked in the text." : ""));
  };
  const pick = async (names: string[]) => {
    const problem = await onNeed(names);
    if (problem) return problem;
    const picked = names.flatMap((name) => library.find((one) => one.name === name) ?? []);
    const isIn = run(insertSections(editor.state, picked.map((one) => librarySectionNode(one, newSectionId())), adding ?? rows.length));
    if (!isIn) return "Nothing was added. Open this again to see what the library has.";
    setAdding(null);
    done(countNoun(picked.length, "section") + " added.");
    return null;
  };
  const isFollowing = (row: TemplateRow) => row.links.length > 0;
  // Told by the wording, which is there for everybody; the library itself is only for who may read it.
  const isGone = (row: TemplateRow) => row.links.some((name) => !words.has(name));
  const entry = (words: string, onClick: () => void, close: () => void, className?: string) => (
    <button
      type="button"
      className={className}
      onClick={() => {
        close();
        onClick();
      }}
    >
      {words}
    </button>
  );
  const rowOf = (id: string) => rows.find((one) => one.id === id)!;
  const open = rows.find((one) => one.id === settings);
  return (
    <>
      {signature ? <SignatureSettings key={signature.at} editor={editor} signature={signature} /> : null}
      {agreement ? <AgreementSettings key={agreement.at} editor={editor} agreement={agreement} /> : null}
      <Card title="Sections" subtitle={rows.length > 0 ? "In the order they print. What is off leaves the paper; press its name to see it." : "Pick them from the library or write your own. They print in the order of this list."}>
        <SectionRows
          rows={rows}
          chosen={chosen}
          hot={hot}
          canEdit={canEdit}
          switchWords=", on at the start"
          said={said}
          onChoose={choose}
          onHot={(id) => hot !== id && editor.view.dispatch(editor.state.tr.setMeta(SECTION_VIEW, { hot: id }).setMeta("addToHistory", false))}
          onSwitch={(id, on) => run(changeSection(editor.state, id, { use: on ? "on" : "off" }))}
          onMove={(id, index) => run(moveSection(editor.state, id, index))}
          onAdd={setAdding}
          menuBefore={(row, close) => entry("Settings", () => setSettings(row.id), close)}
          menuAfter={({ id }, close) => {
            const row = rowOf(id);
            return (
              <>
                {isFollowing(row) ? (isGone(row) ? null : entry("Make its own copy", () => void own(row), close)) : canShare ? entry("Save to library", () => void share(row), close) : null}
                {entry("Remove", () => remove(row), close, "pop-out")}
              </>
            );
          }}
          under={({ id }) => {
            const row = rowOf(id);
            const from = library.find((one) => one.name === (row.link ?? row.links[0]));
            if (!isFollowing(row)) {
              const parts = splitSection(row);
              return (
                <>
                  <p>{"Only in this template." + (canEdit ? " Change its words in the paper." : "")}</p>
                  {canEdit && canShare ? <button type="button" className="secs-link" disabled={sharing !== null} onClick={() => void share(row)}>{sharing === id ? "Saving to the library…" : "Save to library"}</button> : null}
                  {canEdit && parts ? <SplitByHeadings editor={editor} id={id} parts={parts} /> : null}
                </>
              );
            }
            return (
              <>
                <p>{isGone(row) ? "What it follows is no longer in the library." : row.link ? "Its words follow the library." : "Part of its words follow the library."}</p>
                {from ? <Link className="secs-link" href={"/setup/sections/" + from.id}>Open in library</Link> : null}
                {canEdit && !isGone(row) ? <button type="button" className="secs-link" onClick={() => void own(row)}>Make its own copy</button> : null}
              </>
            );
          }}
        />
      </Card>
      {adding === null ? null : (
        <AddSectionDialog
          place="template"
          sections={library}
          used={new Set(rows.flatMap((row) => row.links))}
          onPick={pick}
          onWrite={(values) => {
            const isIn = run(insertSections(editor.state, [writtenSection(values, newSectionId())], adding));
            setAdding(null);
            if (isIn) done("Section added.");
          }}
          onClose={() => setAdding(null)}
        />
      )}
      {open ? (
        <SectionSettingsDialog
          attrs={open.attrs}
          doc={editor.getJSON() as TiptapNode}
          specs={specs}
          onSave={(changes) => {
            run(changeSection(editor.state, open.id, changes));
            setSettings(null);
          }}
          onClose={() => setSettings(null)}
        />
      ) : null}
    </>
  );
}
