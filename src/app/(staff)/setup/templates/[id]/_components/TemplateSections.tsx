"use client";

import { useEffect, useState } from "react";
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
import { AddSectionDialog } from "@/components/sections/AddSectionDialog";
import { SectionRows } from "@/components/sections/SectionRows";
import { Card, useToast } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { countNoun } from "@/lib/labels/count-noun";
import { librarySectionNode } from "@/lib/templates/library/library-section-node";
import { ownCopyOf } from "@/lib/templates/library/own-copy-of";
import { sectionShareProblem } from "@/lib/templates/library/section-share-problem";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import type { TiptapNode } from "@/lib/templates/tiptap-types";
import type { LibrarySection } from "@/server/templates/library/list-library-sections";
import { newTemplateSection } from "../_lib/new-template-section";
import { splitSection } from "../_lib/split-section";
import { templateRows, type TemplateRow } from "../_lib/template-rows";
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
  /** Wording the page has got to know by itself. */
  onWords: (words: Record<string, TiptapNode>) => void;
  specs: readonly FieldSpec[];
  canEdit: boolean;
  /** Whether they may put a section in the library. */
  canShare: boolean;
}

// The left side of a template's page: its sections, with everything that can be done with one. All of it is a change of the text in the editor, so Undo takes it back and Publish keeps it.
export function TemplateSections({ editor, templateId, library, words, onNeed, onWords, specs, canEdit, canShare }: TemplateSectionsProps) {
  const { toast } = useToast();
  const [adding, setAdding] = useState<number | null>(null);
  const [settings, setSettings] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const { chosen = null, hot = null } = SECTION_VIEW.getState(editor.state) ?? {};
  const rows = templateRows(editor.state, library);
  const signature = selectedSignature(editor.state);
  const agreement = selectedAgreement(editor.state);
  useEffect(() => {
    let count = 0;
    // The second word in a row is said again too: a no-break space makes it another text.
    const hear = ({ transaction }: { transaction: Transaction }) => {
      if (transaction.docChanged && isHistoryTransaction(transaction)) setSaid(((transaction.getMeta("history$") as { redo?: boolean } | undefined)?.redo ? "Done again." : "Undone.") + "\u00a0".repeat(count++ % 2));
    };
    editor.on("transaction", hear);
    return () => void editor.off("transaction", hear);
  }, [editor]);
  const run = (tr: Transaction | null) => tr && editor.view.dispatch(tr);
  const undo = { label: "Undo", onClick: () => void editor.commands.undo() };
  const tell = (message: string, isUndoable = true) => toast(message, isUndoable ? { key: "template-sections", action: undo } : { key: "template-sections" });
  const choose = (id: string | null) => {
    run(chooseSection(editor.state, id));
    const shown = id === null ? null : editor.view.dom.querySelector(".tpl-sec-on");
    shown?.scrollIntoView({ block: "nearest", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const own = (row: TemplateRow) => {
    run(writeSection(editor.state, row.id, ownCopyOf(row.node.content ?? [], words)));
    tell("This template has its own copy now.");
  };
  const share = async (row: TemplateRow) => {
    const problem = sectionShareProblem(row.node.content ?? []);
    if (problem) return tell(problem + ".", false);
    const { use, numberStop, posts, ...attrs } = row.attrs;
    const section = { type: row.node.type, attrs: { ...attrs, use, ...(numberStop ? { numberStop } : {}), ...(posts ? { posts } : {}) }, content: row.node.content };
    // The editor's attributes are objects without a prototype, which the server refuses: as text and back they are plain.
    const result = await shareSectionAction(templateId, JSON.parse(JSON.stringify(section))).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    if (!result.ok) return tell(result.error, false);
    onWords({ [result.name]: { type: "doc", content: row.node.content } });
    // Not one step with the words before it, so that Undo gives them back.
    run(writeSection(editor.state, row.id, result.content));
    tell(row.name + " is in the library.", false);
  };
  const remove = (row: TemplateRow) => {
    const pointing = listRefs(editor.getJSON() as TiptapNode).filter((id) => id === row.id).length;
    run(removeSection(editor.state, row.id));
    tell(row.name + " removed." + (pointing > 0 ? " " + countNoun(pointing, "reference") + " to it " + (pointing === 1 ? "is" : "are") + " marked in the text." : ""));
  };
  const pick = async (names: string[]) => {
    const problem = await onNeed(names);
    if (problem) return problem;
    const picked = names.flatMap((name) => library.find((one) => one.name === name) ?? []);
    run(insertSections(editor.state, picked.map((one) => librarySectionNode(one, newSectionId())), adding ?? rows.length));
    setAdding(null);
    tell(countNoun(picked.length, "section") + " added.");
    return null;
  };
  const isFollowing = (row: TemplateRow) => row.links.length > 0;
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
                {isFollowing(row) ? entry("Make its own copy", () => own(row), close) : canShare ? entry("Save to library", () => void share(row), close) : null}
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
                  <p>Only in this template. Change its words in the paper.</p>
                  {canEdit && canShare ? <button type="button" className="secs-link" onClick={() => void share(row)}>Save to library</button> : null}
                  {canEdit && parts ? <SplitByHeadings editor={editor} id={id} parts={parts} /> : null}
                </>
              );
            }
            return (
              <>
                <p>{from ? (row.link ? "Its words follow the library." : "Part of its words follow the library.") : "What it follows is no longer in the library."}</p>
                {from ? <Link className="secs-link" href={"/setup/sections/" + from.id}>Open in library</Link> : null}
                {canEdit && from ? <button type="button" className="secs-link" onClick={() => own(row)}>Make its own copy</button> : null}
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
            run(insertSections(editor.state, [newTemplateSection(values)], adding));
            setAdding(null);
            tell("Section added.");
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
