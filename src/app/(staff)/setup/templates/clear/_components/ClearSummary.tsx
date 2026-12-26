"use client";

import { useState } from "react";
import { Button, Field, TextInput } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { BinMoveStop } from "@/lib/templates/clear/bin-move-stops";
import type { ClearResult } from "@/lib/templates/clear/clear-result";
import { BinMoveStops } from "../../../bin/_components/BinMoveStops";

export interface ClearSummaryProps {
  result: ClearResult;
  stops: readonly BinMoveStop[];
  pending: boolean;
  error: string | null;
  onClear: (word: string) => void;
}

const WORD = "REMOVE";

// What the ticks mean: how much goes and stays, what is touched, what stops it, and the word to type before the button works.
export function ClearSummary({ result, stops, pending, error, onClear }: ClearSummaryProps) {
  const [word, setWord] = useState("");
  const { templates, sections, presets, drafts, runs } = result;
  const paused = new Set(result.automations.filter((one) => !one.on).map((one) => one.id)).size;
  const touched = [
    presets.length > 0 ? countNoun(presets.length, "preset") + ": says what is missing" : null,
    drafts > 0 ? countNoun(drafts, "saved draft") + ": goes on without the template" : null,
    paused > 0 ? countNoun(paused, "automation that is off", "automations that are off") + ": needs another template first" : null,
    runs > 0 ? countNoun(runs, "document an automation still has to make", "documents automations still have to make") + ": asks for another template" : null,
  ].filter((line) => line !== null);
  const nothing = templates.go.length + sections.go.length === 0;
  return (
    <section className="card" aria-label="What happens">
      <div className="card-h">
        <h2>What happens</h2>
      </div>
      <table className="clear-counts">
        <thead>
          <tr>
            <td />
            <th scope="col">Goes</th>
            <th scope="col">Stays</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Templates</th>
            <td>{templates.go.length}</td>
            <td>{templates.stay.length}</td>
          </tr>
          <tr>
            <th scope="row">Sections</th>
            <td>{sections.go.length}</td>
            <td>{sections.stay.length}</td>
          </tr>
        </tbody>
      </table>
      {touched.length > 0 ? (
        <div className="stack">
          <h3>Also touched</h3>
          {touched.map((line) => (
            <span key={line} className="mut">
              {line}
            </span>
          ))}
        </div>
      ) : null}
      <p className="mut">Documents already made, signed or finalised stay as they are, and a batch already started finishes.</p>
      <BinMoveStops stops={stops} />
      {nothing ? <p className="mut">Everything stays, so there is nothing to remove.</p> : null}
      {nothing || stops.length > 0 ? null : (
        <form
          className="stack"
          onSubmit={(event) => {
            event.preventDefault();
            if (word.trim() === WORD && !pending) onClear(word.trim());
          }}
        >
          <Field label={"Type " + WORD + " to go on"}>
            <TextInput value={word} autoComplete="off" spellCheck={false} onChange={(event) => setWord(event.target.value)} />
          </Field>
          <div>
            <Button type="submit" variant="danger" disabled={pending || word.trim() !== WORD}>
              {pending ? "Moving…" : "Move to recycle bin"}
            </Button>
          </div>
        </form>
      )}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </section>
  );
}
