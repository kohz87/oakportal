"use client";

import { useState, type ReactNode } from "react";
import { AddSectionDialog } from "@/components/sections/AddSectionDialog";
import type { LibraryPick } from "@/components/sections/LibraryPicks";
import { SectionRows } from "@/components/sections/SectionRows";
import { Card } from "@/components/ui/Card";
import { FieldWarning } from "@/components/ui/FieldWarning";
import { useToast } from "@/components/ui/useToast";
import { orderWithAdded } from "@/lib/live-doc/sections/order-with-added";
import type { LiveDocument } from "@/lib/live-doc/live-document";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { AddedSection } from "@/lib/templates/sections/document-sections-schema";
import { newAddedId } from "@/lib/templates/sections/new-added-id";
import { loadSectionPicksAction } from "../actions/load-section-picks-action";
import type { AddSections } from "../_lib/desk-types";
import type { LivePeopleList } from "../_lib/live-people-lists";
import { peopleCountText } from "../_lib/people-count-text";
import type { DeskSections } from "../_lib/use-desk-sections";

export interface SectionsCardProps {
  sections: DeskSections;
  live: LiveDocument;
  /** The text is on the page and can be changed. */
  canEdit: boolean;
  /** Puts new sections in the document. */
  onAdd: AddSections;
  /** Goes to the words of a section in the paper. */
  onWords: (id: string) => void;
  /** Somebody chose a section by its name. */
  onChosen: () => void;
  /** What its sections still need, in words. */
  need: string | null;
  /** The lists of people that stand under their section, by the id of its row, and how one is drawn. */
  people?: ReadonlyMap<string, readonly LivePeopleList[]>;
  drawPeople?: (list: LivePeopleList) => ReactNode;
}

const NO_PEOPLE: ReadonlyMap<string, readonly LivePeopleList[]> = new Map();

// The sections of one document in the order they print, with everything that can be done with one. All of it is for this document alone.
export function SectionsCard({ sections, live, canEdit, onAdd, onWords, onChosen, need, people = NO_PEOPLE, drawPeople }: SectionsCardProps) {
  const { toast } = useToast();
  const [adding, setAdding] = useState<{ index: number; picks: readonly LibraryPick[] } | null>(null);
  const rows = sections.rows.map((row) => {
    const [list, ...others] = people.get(row.id) ?? [];
    return list && others.length === 0 ? { ...row, about: peopleCountText(list, row.about) } : row;
  });
  const open = async (index: number) => {
    const read = await loadSectionPicksAction().catch(() => null);
    if (!read?.ok) toast((read?.error ?? "Oakportal could not be reached.") + " You can still write your own section.", { key: "live-document" });
    setAdding({ index, picks: read?.ok ? read.sections : [] });
  };
  const add = async (added: AddedSection[], numbered: boolean): Promise<string | null> => {
    const ids = added.map(({ id }) => id);
    const problem = await onAdd(added, orderWithAdded(live, ids, adding?.index ?? rows.length, numbered), numbered);
    if (problem) return problem;
    setAdding(null);
    sections.added(ids);
    return null;
  };
  const rowOf = (id: string) => rows.find((one) => one.id === id);
  // A section of the template has the name it has in the library, unless somebody gave it another.
  const names = new Set(rows.map(({ name }) => name.trim().toLowerCase()));
  return (
    <Card title="Sections" subtitle="What is on is printed, in this order.">
      <SectionRows
        rows={rows}
        chosen={sections.chosen}
        hot={sections.hot}
        canEdit={canEdit}
        onChoose={(id) => {
          sections.choose(id);
          if (id !== null) onChosen();
        }}
        onHot={sections.markHot}
        onSwitch={sections.switchSection}
        onMove={sections.move}
        onAdd={(index) => void open(index)}
        below={({ id }) => {
          const lists = people.get(id);
          return lists?.map((one) => (
            <div key={one.list} role="group" aria-label={one.title}>
              {lists.length > 1 ? <h3>{one.title}</h3> : null}
              {drawPeople?.(one)}
            </div>
          ));
        }}
        menuAfter={({ id, name, on }, close) => {
          const entry = (words: string, run: () => void, className?: string) => (
            <button
              type="button"
              className={className}
              onClick={() => {
                close();
                run();
              }}
            >
              {words}
            </button>
          );
          return (
            <>
              {on ? entry("Change its words", () => onWords(id)) : null}
              {rowOf(id)?.added ? entry("Remove", () => sections.remove(id, name), "pop-out") : null}
            </>
          );
        }}
      />
      {need ? <FieldWarning>{need}</FieldWarning> : null}
      {adding ? (
        <AddSectionDialog
          place="document"
          sections={adding.picks}
          used={new Set(adding.picks.filter(({ label }) => names.has(label.trim().toLowerCase())).map(({ name }) => name))}
          onPick={(library) => add(library.map((name) => ({ id: newAddedId(), library: name, once: true })), adding.picks.some(({ name, kind }) => kind === "resolution" && library.includes(name)))}
          onWrite={({ name, category, wording, use }) => add([{ id: newAddedId(), own: { name, category: category as "RESOLUTION", wording, use } }], category === SECTION_KINDS.resolution.category)}
          onClose={() => setAdding(null)}
        />
      ) : null}
    </Card>
  );
}
