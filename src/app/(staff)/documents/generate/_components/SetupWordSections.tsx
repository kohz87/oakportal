"use client";

import { useState } from "react";
import { SectionRows } from "@/components/sections/SectionRows";
import { WriteSectionForm } from "@/components/sections/WriteSectionForm";
import { Card, Dialog, useToast } from "@/components/ui";
import { FieldWarning } from "@/components/ui/FieldWarning";
import { countNoun } from "@/lib/labels/count-noun";
import { SECTION_KINDS } from "@/lib/templates/library/section-kinds";
import type { ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { RESOLUTIONS_TEXT_KEY } from "@/lib/templates/resolutions/resolutions-text-key";
import { newSectionId } from "@/lib/templates/sections/new-section-id";
import type { DocumentAt } from "../_lib/document-at";
import { ownAnswers } from "../_lib/own-answers";
import { setResolutions } from "../_lib/set-resolutions";
import type { OpenedDocument } from "../_lib/setup-types";
import type { WizardState } from "../_lib/wizard-types";
import { SetupSubject } from "./SetupSubject";

export interface SetupWordSectionsProps {
  at: DocumentAt;
  one: OpenedDocument;
  state: WizardState;
  change: (next: (now: WizardState) => WizardState) => WizardState;
}

const NOT_HERE = SECTION_KINDS.ordinary.category;

// The numbered sections of a document made from a Word file, which takes them in as text: the file has no other sections, and none of the library fit in it, so each is written here.
export function SetupWordSections({ at, one, state, change }: SetupWordSectionsProps) {
  const { toast } = useToast();
  const [chosen, setChosen] = useState<string | null>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [writing, setWriting] = useState<{ index: number; id: string | null } | null>(null);
  if (!one.word || !one.resolutions) return null;
  const { problems, takesSubject, leftOut, ...read } = one.resolutions;
  const list = ownAnswers(state.own, at).resolutions ?? read;
  const { items } = list;
  const put = (next: ResolutionList["items"]) => change((now) => ({ ...now, own: setResolutions(now.own, at, { ...list, items: next }) }));
  const on = items.filter((item) => item.on !== false).map(({ id }) => id);
  const nameOf = (heading: string) => heading || "Without a heading";
  const rows = items.map((item) => ({ id: item.id, name: nameOf(item.heading), number: item.on === false ? null : on.indexOf(item.id) + 1 + ".", about: SECTION_KINDS.resolution.label + (item.on === false ? ", off" : ""), always: false, on: item.on !== false }));
  const edited = items.find(({ id }) => id === writing?.id);
  return (
    // Next blank leads here while there is none.
    <div data-live-key={RESOLUTIONS_TEXT_KEY}>
      <Card title="Sections" subtitle="What is on is printed, in this order.">
        {leftOut.length > 0 ? <FieldWarning>{"A Word file takes in no section of the library, so " + countNoun(leftOut.length, "resolution") + " of this template " + (leftOut.length === 1 ? "is" : "are") + " left out: " + leftOut.join(", ") + ". Write the words here, or use the Oakportal version of the template."}</FieldWarning> : null}
        {takesSubject ? <SetupSubject at={at} read={read} state={state} change={change} /> : null}
        {rows.length === 0 ? <p className="sub">Nothing yet.</p> : null}
        <SectionRows
          rows={rows}
          chosen={chosen}
          hot={hot}
          canEdit
          onChoose={setChosen}
          onHot={setHot}
          onSwitch={(id, next) => put(items.map((item) => (item.id === id ? { ...item, on: next ? undefined : false } : item)))}
          onMove={(id, index) => {
            const from = items.findIndex((item) => item.id === id);
            put(items.toSpliced(from, 1).toSpliced(index, 0, items[from]!));
          }}
          onAdd={(index) => setWriting({ index, id: null })}
          under={({ id }) => (problems[id] ? <p>{problems[id]}</p> : null)}
          menuAfter={({ id, name }, close) => (
            <>
              <button
                type="button"
                onClick={() => {
                  close();
                  setWriting({ index: items.findIndex((item) => item.id === id), id });
                }}
              >
                Change its words
              </button>
              <button
                type="button"
                className="pop-out"
                onClick={() => {
                  close();
                  put(items.filter((item) => item.id !== id));
                  toast(name + " removed.", { key: "live-document", action: { label: "Undo", onClick: () => void change((now) => ({ ...now, own: setResolutions(now.own, at, list) })) } });
                }}
              >
                Remove
              </button>
            </>
          )}
        />
      </Card>
      <Dialog open={writing !== null} onClose={() => setWriting(null)} label={edited ? "Change its words" : "Add section"}>
        <h2>{edited ? "Change its words" : "Add section"}</h2>
        {writing ? (
          <WriteSectionForm
            without={[NOT_HERE, SECTION_KINDS.scope.category]}
            asksStart={false}
            from={edited ? { name: edited.heading, wording: edited.kind === "CUSTOM" ? edited.body : "" } : undefined}
            onCancel={() => setWriting(null)}
            onAdd={({ name, wording }) => {
              const item = { id: edited?.id ?? newSectionId(), kind: "CUSTOM" as const, heading: name, body: wording, ...(edited?.on === false ? { on: false as const } : {}) };
              put(items.toSpliced(writing.index, edited ? 1 : 0, item));
              setWriting(null);
              if (!edited) toast("Section added.", { key: "live-document" });
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
