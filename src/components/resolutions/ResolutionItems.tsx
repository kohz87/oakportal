"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Field } from "@/components/ui/Field";
import { TextInput } from "@/components/ui/TextInput";
import { numberCopies } from "@/lib/templates/resolutions/number-copies";
import { MAX_RESOLUTIONS, type ResolutionItem, type ResolutionList } from "@/lib/templates/resolutions/resolution-list-schema";
import { AddResolution } from "./AddResolution";
import type { LoadClauses } from "./ClausePicker";
import { ResolutionRow } from "./ResolutionRow";
import { ResolutionWordingForm } from "./ResolutionWordingForm";

export interface ResolutionItemsProps {
  list: ResolutionList;
  /** Why a resolution cannot be printed, by its id. */
  problems?: Readonly<Record<string, string>>;
  /** The template has a line for the subject above the first resolution. */
  takesSubject: boolean;
  /** Its words are changed here, not in a text beside the list. */
  editable?: boolean;
  disabled?: boolean;
  loadClauses: LoadClauses;
  /** said: what was done, for a message. Empty while somebody types. */
  onChange: (next: ResolutionList, said: string) => void;
}

const NONE: Readonly<Record<string, string>> = {};

// The resolutions of a document or of a template, in the order they are numbered.
export function ResolutionItems({ list, problems = NONE, takesSubject, editable = false, disabled = false, loadClauses, onChange }: ResolutionItemsProps) {
  const [editing, setEditing] = useState<ResolutionItem | null>(null);
  const { items } = list;
  const put = (next: readonly ResolutionItem[], said: string) => onChange({ ...list, items: numberCopies(next) }, said);
  const numbered = items.filter((item) => item.on !== false).map((item) => item.id);
  const move = (at: number, by: -1 | 1) => {
    const next = [...items];
    next.splice(at + by, 0, ...next.splice(at, 1));
    put(next, by < 0 ? "Moved up." : "Moved down.");
  };
  return (
    <div className="stack">
      {takesSubject ? (
        <Field label="Subject line">
          <TextInput value={list.subject} maxLength={300} disabled={disabled} placeholder="Nothing is printed while this is empty" onChange={(event) => onChange({ ...list, subject: event.target.value }, "")} />
        </Field>
      ) : null}
      {items.length === 0 ? <p className="sub">No resolutions yet.</p> : null}
      <ol className="live-switches res-items">
        {items.map((item, at) => (
          <ResolutionRow
            key={item.id}
            item={item}
            number={item.on === false ? null : numbered.indexOf(item.id) + 1}
            first={at === 0}
            last={at === items.length - 1}
            disabled={disabled}
            problem={problems[item.id]}
            onEdit={editable ? () => setEditing(item) : undefined}
            onSwitch={(on) => put(items.map((one) => (one.id === item.id ? { ...one, on: on ? undefined : false } : one)), on ? "Switched on." : "Switched off. Its text is kept for later.")}
            onMove={(by) => move(at, by)}
            onRemove={() => put(items.filter((one) => one.id !== item.id), "Resolution removed.")}
          />
        ))}
      </ol>
      <div className="acts">
        <AddResolution loadClauses={loadClauses} disabled={disabled || items.length >= MAX_RESOLUTIONS} onAdd={(item) => put([...items, item], "Resolution added.")} />
      </div>
      <Dialog open={editing !== null} onClose={() => setEditing(null)} label="Edit the resolution">
        <h2>Edit the resolution</h2>
        {editing ? (
          <ResolutionWordingForm
            key={editing.id}
            heading={editing.heading}
            body={editing.kind === "CUSTOM" ? editing.body : null}
            save="Done"
            onCancel={() => setEditing(null)}
            onSave={(heading, body) => {
              setEditing(null);
              put(items.map((one) => (one.id !== editing.id ? one : one.kind === "CUSTOM" ? { ...one, heading, body } : { ...one, heading })), "");
            }}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
