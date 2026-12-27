"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Transaction } from "@tiptap/pm/state";
import { isHistoryTransaction } from "@tiptap/pm/history";
import type { Editor } from "@tiptap/react";
import { bringIntoSight } from "@/components/editor/bring-into-sight";
import { addFields } from "@/components/editor/fields/add-fields";
import { FieldClashDialog } from "@/components/editor/fields/FieldClashDialog";
import { changeSection } from "@/components/editor/change-section";
import { chooseSection } from "@/components/editor/choose-section";
import { insertSections } from "@/components/editor/insert-sections";
import { moveSection } from "@/components/editor/move-section";
import { removeSection } from "@/components/editor/remove-section";
import { SECTION_VIEW } from "@/components/editor/section-view";
import { selectedAgreement } from "@/components/editor/selected-agreement";
import { selectedSignature } from "@/components/editor/selected-signature";
import { useSectionsFolded } from "@/components/editor/use-sections-folded";
import { wordsBox } from "@/components/editor/words-box";
import { writeSection } from "@/components/editor/write-section";
import { pieceRows } from "@/components/editor/piece-rows";
import { setSection } from "@/components/editor/set-section";
import { AddSectionDialog } from "@/components/sections/AddSectionDialog";
import { SectionRows } from "@/components/sections/SectionRows";
import { Card } from "@/components/ui";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";
import { countNoun } from "@/lib/labels/count-noun";
import { groupShare } from "@/lib/templates/library/group-share";
import { librarySectionNodes } from "@/lib/templates/library/library-section-nodes";
import { writtenSections } from "@/lib/templates/library/written-sections";
import { ownCopyOf } from "@/lib/templates/library/own-copy-of";
import { sectionShareProblem } from "@/lib/templates/library/section-share-problem";
import { dropEmptyLooks } from "@/lib/templates/block-look/drop-empty-looks";
import type { DefinitionClash } from "@/lib/templates/own-fields/definition-clashes";
import { incomingClashes } from "@/lib/templates/own-fields/incoming-clashes";
import { linkedDefinitions } from "@/lib/templates/own-fields/linked-definitions";
import { ownSectionWithFields } from "@/lib/templates/own-fields/own-section-with-fields";
import { readDefinitions } from "@/lib/templates/own-fields/read-definitions";
import { specDefinition } from "@/lib/templates/own-fields/spec-definition";
import { specsNow } from "@/lib/templates/own-fields/specs-now";
import { templateFields } from "@/lib/templates/own-fields/template-fields";
import { listRefs } from "@/lib/templates/sections/list-refs";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import { setGroupAttrs } from "@/lib/templates/sections/parts/set-group-attrs";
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
  const [clash, setClash] = useState<{ picked: LibrarySection[]; clashes: DefinitionClash[]; at: number } | null>(null);
  const [settings, setSettings] = useState<string | null>(null);
  const [said, setSaid] = useState("");
  const [folded] = useSectionsFolded();
  // The section somebody just chose in the list. It is brought into sight once the list is drawn again: on a phone that stands above the paper, and moves it.
  const [sought, setSought] = useState<{ id: string } | null>(null);
  useEffect(() => {
    if (sought) bringIntoSight(wordsBox(editor.view.dom.querySelectorAll(".tpl-sec-on")), true);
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
    const row = pieceRows(editor.state.doc).find(([head]) => head.attrs.id === id);
    return row ? JSON.stringify(row.map(({ from }) => editor.state.doc.nodeAt(from)!.content)) : null;
  };
  // The wording that just came in is in the editor before this component is drawn with it.
  const latestWords = () => SECTION_VIEW.getState(editor.state)?.words ?? words;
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
    if (!before || textOf(row.id) !== before) return say(row.name + " was changed meanwhile, so it was left as it is.");
    const [head, ...under] = row.nodes;
    // The fields made in the library come along.
    const fields = linkedDefinitions({ type: "doc", content: row.nodes }, now).map(({ field }) => field);
    if (run(addFields(writeSection(editor.state, row.id, ownCopyOf(head.content ?? [], now), Object.fromEntries(under.map((one) => [one.attrs.id, ownCopyOf(one.content ?? [], now)]))), fields))) done("This template has its own copy now.");
    else say("The words of " + row.name + " are not in the library any more, so there is nothing to copy.");
  });
  const headingOf = (name: string) => library.find((one) => one.name === name)?.heading ?? null;
  const share = (row: TemplateRow) => alone(async () => {
    const [head, part] = row.nodes;
    const shared = part && groupShare(row.nodes);
    const problem = sectionShareProblem(row.node.content ?? [], headingOf) ?? (shared && "problem" in shared ? shared.problem : null);
    if (problem) return say(problem + ".");
    const before = textOf(row.id);
    // The editor's attributes are objects without a prototype, which the server refuses: as text and back they are plain.
    const plain = (node: TiptapNode): unknown => JSON.parse(JSON.stringify(dropEmptyLooks(node)));
    setSharing(row.id);
    const result = await shareSectionAction(templateId, plain(head), part && plain(part), readDefinitions(JSON.parse(JSON.stringify(editor.getJSON())))).catch(() => ({ ok: false as const, error: "Couldn't reach the server. Check your connection and try again." }));
    setSharing(null);
    if (!result.ok) return say(result.error);
    onWords({ [result.name]: result.wording });
    if (!before || textOf(row.id) !== before) return say(row.name + " is in the library as it was when you pressed. You changed it since, so this template keeps its own words.");
    if (run(writeSection(editor.state, row.id, result.content, part && result.under ? { [part.attrs.id]: result.under } : {}))) done(row.name + " is in the library. Undo gives this template its own copy back; the section stays in the library.");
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
    const clashes = incomingClashes(editor.getJSON() as TiptapNode, latestWords(), specs, names);
    const at = adding ?? rows.length;
    if (clashes.length > 0) setClash({ picked, clashes, at });
    else if (!put(picked, at)) return "Nothing was added. Open this again to see what the library has.";
    setAdding(null);
    return null;
  };
  // way: what was chosen for the fields that are here under the same name for something else.
  const put = (picked: readonly LibrarySection[], at: number, clashes: readonly DefinitionClash[] = [], way?: "one" | "both") => {
    const words = latestWords();
    const others: { key: string; label: string }[] = templateFields(editor.getJSON() as TiptapNode, words, specs);
    const parts = picked.map((one) => {
      const nodes = librarySectionNodes(one, newSectionId());
      const part = way === "both" ? ownSectionWithFields(nodes, { clashes, words, others }) : { nodes, fields: [] };
      others.push(...part.fields);
      return part;
    });
    const chosen = way === "one" ? clashes.map(({ key, here }) => specDefinition(key, here)) : parts.flatMap(({ fields }) => fields);
    const isIn = run(addFields(insertSections(editor.state, parts.flatMap(({ nodes }) => nodes), at), chosen));
    if (isIn) done(countNoun(picked.length, "section") + " added.");
    return isIn;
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
  // Hidden by the button in the bar at the foot (SectionsSwitch.tsx). What is set beside a signature or an agreement still stands here.
  const isFolded = folded && rows.length > 0;
  const rowOf = (id: string) => rows.find((one) => one.id === id)!;
  const open = rows.find((one) => one.id === settings);
  return (
    <>
      {signature ? <SignatureSettings key={signature.at} editor={editor} signature={signature} /> : null}
      {agreement ? <AgreementSettings key={agreement.at} editor={editor} agreement={agreement} /> : null}
      {isFolded ? null : <Card title="Sections" subtitle={rows.length > 0 ? "In the order they print. What is off leaves the paper; press its name to see it." : "Pick them from the library or write your own. They print in the order of this list."}>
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
      </Card>}
      {adding === null ? null : (
        <AddSectionDialog
          place="template"
          sections={library}
          used={new Set(rows.flatMap((row) => row.links))}
          onPick={pick}
          onWrite={(values) => {
            const isIn = run(insertSections(editor.state, writtenSections(values, newSectionId()), adding));
            setAdding(null);
            if (isIn) done("Section added.");
          }}
          onClose={() => setAdding(null)}
        />
      )}
      {clash ? (
        <FieldClashDialog
          clashes={clash.clashes}
          onOne={() => {
            put(clash.picked, clash.at, clash.clashes, "one");
            setClash(null);
          }}
          onBoth={() => {
            put(clash.picked, clash.at, clash.clashes, "both");
            setClash(null);
          }}
          onClose={() => setClash(null)}
        />
      ) : null}
      {open ? (
        <SectionSettingsDialog
          attrs={open.attrs}
          blocks={open.node.content ?? []}
          doc={editor.getJSON() as TiptapNode}
          specs={specsNow(editor.getJSON() as TiptapNode, words, specs)}
          onSave={(now) => {
            run(setSection(editor.state, open.id, setGroupAttrs(open.nodes, now)));
            setSettings(null);
          }}
          onClose={() => setSettings(null)}
        />
      ) : null}
    </>
  );
}
