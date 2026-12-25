"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { SearchField } from "@/components/ui/SearchField";
import { countNoun } from "@/lib/labels/count-noun";
import type { ClauseChoice } from "@/lib/templates/resolutions/clause-choice";

export type LoadClauses = () => Promise<{ ok: true; clauses: ClauseChoice[] } | { ok: false; error: string }>;

export interface ClausePickerProps {
  load: LoadClauses;
  onPick: (clause: ClauseChoice) => void;
}

const LOST = "Oakportal could not be reached. Check your connection and try again.";

// The standard clauses, searched by name, heading and description. They are read when the picker opens.
export function ClausePicker({ load, onPick }: ClausePickerProps) {
  const [query, setQuery] = useState("");
  const [tries, setTries] = useState(0);
  const [found, setFound] = useState<Awaited<ReturnType<LoadClauses>> | null>(null);
  useEffect(() => {
    let here = true;
    void load().catch(() => ({ ok: false as const, error: LOST })).then((result) => void (here && setFound(result)));
    return () => {
      here = false;
    };
  }, [load, tries]);
  if (!found) return <p className="sub" role="status">Reading the standard clauses…</p>;
  if (!found.ok)
    return (
      <div className="stack">
        <p className="form-error" role="alert">{found.error}</p>
        <Button size="sm" onClick={() => (setFound(null), setTries(tries + 1))}>Try again</Button>
      </div>
    );
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = found.clauses.filter((clause) => words.every((word) => (clause.name + " " + clause.heading + " " + clause.about).toLowerCase().includes(word)));
  const groups = [
    { title: "For resolutions", clauses: shown.filter((clause) => clause.forResolutions) },
    { title: "Other standard clauses", clauses: shown.filter((clause) => !clause.forResolutions) },
  ].filter((group) => group.clauses.length > 0);
  return (
    <div className="stack">
      <SearchField placeholder="Search standard clauses" value={query} onChange={setQuery} announcement={words.length > 0 ? countNoun(shown.length, "clause") + " found" : ""} />
      {groups.length === 0 ? <p className="sub">{found.clauses.length === 0 ? "There are no standard clauses yet. They are made in Setup." : "No standard clause matches that search."}</p> : null}
      {groups.map((group) => (
        <section key={group.title} aria-label={group.title}>
          <p className="foot-note">{group.title}</p>
          <div className="tpl-sec-list res-clauses">
            {group.clauses.map((clause) => (
              <button key={clause.id} type="button" className="tpl-sec-pick" onClick={() => onPick(clause)}>
                {clause.name}
                {clause.about ? <span className="tpl-sec-use">{clause.about}</span> : null}
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
