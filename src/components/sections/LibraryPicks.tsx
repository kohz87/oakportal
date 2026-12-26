"use client";

import { useState, type FormEvent } from "react";
import { Button, SearchField } from "@/components/ui";
import { SECTION_KINDS, type SectionKind } from "@/lib/templates/library/section-kinds";

// first: how its wording begins.
export type LibraryPick = { name: string; label: string; kind: SectionKind; first?: string };

export interface LibraryPicksProps {
  sections: readonly LibraryPick[];
  /** The reference names of those that are in it already, and what that is called: "In this template". */
  used: ReadonlySet<string>;
  usedWords: string;
  busy: boolean;
  /** In the order they were ticked, which is the order they get. */
  onAdd: (names: string[]) => void;
  onCancel: () => void;
}

// Sections of the library to tick, several at once, with a search by name, kind or first words. Those with the same name are told apart by how their wording begins; the others say it where there is room.
export function LibraryPicks({ sections, used, usedWords, busy, onAdd, onCancel }: LibraryPicksProps) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<readonly string[]>([]);
  const wanted = query.trim().toLowerCase();
  const found = sections.filter(({ label, kind, first = "" }) => (label + " " + SECTION_KINDS[kind].label + " " + first).toLowerCase().includes(wanted));
  const nameOf = (one: LibraryPick) => one.label.trim().toLowerCase();
  const alike = new Set(sections.map(nameOf).filter((label, at, all) => all.indexOf(label) !== at));
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (picked.length > 0 && !busy) onAdd([...picked]);
  };
  return (
    <form onSubmit={submit} className="stack form-gap">
      <SearchField className="secs-find" placeholder="Search sections" value={query} onChange={setQuery} announcement={wanted === "" ? "" : found.length + " found"} />
      {found.length > 0 ? (
        <ul className="secs-picks">
          {found.map(({ name, label, kind, first }) => (
            <li key={name} className={alike.has(nameOf({ name, label, kind })) ? "is-alike" : undefined}>
              <label>
                <input type="checkbox" checked={picked.includes(name)} onChange={(event) => setPicked(event.target.checked ? [...picked, name] : picked.filter((one) => one !== name))} />
                <span>
                  <b>{label}</b>
                  <span>{SECTION_KINDS[kind].label}</span>
                  {first ? <span className="secs-first">{first}</span> : null}
                </span>
                {used.has(name) ? <em>{usedWords}</em> : null}
              </label>
            </li>
          ))}
        </ul>
      ) : (
        <p className="secs-none">{sections.length === 0 ? "The library is empty. Write your own." : "Nothing found."}</p>
      )}
      <div className="acts end secs-foot">
        <Button onClick={onCancel}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={picked.length === 0 || busy}>
          {picked.length > 1 ? "Add " + picked.length : "Add"}
        </Button>
      </div>
    </form>
  );
}
