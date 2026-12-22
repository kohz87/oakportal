"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { SideBySide } from "@/components/editor/SideBySide";
import { Button, ButtonLink, Card, Field, SelectInput, TextInput, UnsavedChangesGuard } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { ComposePick, ComposePiece, ComposeSource } from "@/lib/templates/compose/compose-types";
import { findLostRefs } from "@/lib/templates/compose/find-lost-refs";
import { findPiece } from "@/lib/templates/compose/find-piece";
import { mergeQuestions } from "@/lib/templates/compose/merge-questions";
import { describeFieldType } from "@/lib/templates/fields/describe-field-type";
import { composeStatus } from "../_lib/compose-status";
import { switchedOffNote } from "../_lib/switched-off-note";
import { swapPicks } from "../_lib/swap-picks";
import { composeTemplateAction } from "../actions/compose-template-action";
import { PickedRow } from "./PickedRow";
import { SourceCard } from "./SourceCard";

export interface ComposeFormProps {
  sources: readonly ComposeSource[];
  /** Whether the person may make a section a standard clause. */
  canShare: boolean;
}

// New from sections: the templates and their sections at the left, the new template at the right, and a bar that says what is missing or
// creates it. Nothing is stored before Create template.
export function ComposeForm({ sources, canShare }: ComposeFormProps) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const written = sources.filter((source) => !source.word);
  // A template without text has nothing to pick.
  const usable = written.filter((source) => source.pieces.length > 0);
  const empty = written.length - usable.length;
  const [open, setOpen] = useState<string | null>(usable[0]?.id ?? null);
  const [picks, setPicks] = useState<ComposePick[]>([]);
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState<ReadonlyMap<string, string>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const { conflicts, open: unanswered } = mergeQuestions(sources, picks, answers);
  const lost = findLostRefs(sources, picks);
  const offNote = switchedOffNote(sources, picks);
  const status = composeStatus({ picked: picks.length, name, open: unanswered });
  const toggle = (templateId: string, piece: ComposePiece) =>
    setPicks((now) => {
      const without = now.filter((pick) => pick.templateId !== templateId || pick.piece !== piece.index);
      return without.length < now.length ? without : [...now, { templateId, piece: piece.index, mode: piece.clause === null ? "own" : "linked" }];
    });
  const create = () => {
    setError(null);
    start(async () => {
      try {
        const versions = new Map(sources.map((source) => [source.id, source.version]));
        const result = await composeTemplateAction({
          name,
          picks: picks.map((pick) => ({ ...pick, version: versions.get(pick.templateId) })),
          answers: conflicts.flatMap(({ key }) => (answers.has(key) ? [{ key, templateId: answers.get(key) }] : [])),
        });
        if (result.ok && result.id) {
          setCreated(true);
          router.push("/setup/templates/" + result.id);
          return;
        }
        setError(result.error ?? "The template could not be created.");
      } catch {
        setError("Could not reach the server. Check your connection and try again.");
      }
    });
  };
  const words = sources.filter((source) => source.word);
  return (
    <>
      <UnsavedChangesGuard dirty={!created && (picks.length > 0 || name.trim() !== "")} />
      <SideBySide
        even
        start="side"
        labels={{ side: "Pick", text: "Your template (" + picks.length + ")" }}
        side={
          <>
            {usable.map((source) => (
              <SourceCard
                key={source.id}
                source={source}
                picked={new Set(picks.flatMap((pick) => (pick.templateId === source.id ? [pick.piece] : [])))}
                open={open === source.id}
                onToggle={() => setOpen(open === source.id ? null : source.id)}
                onPick={(piece) => toggle(source.id, piece)}
              />
            ))}
            {empty > 0 ? <p className="foot-note">{countNoun(empty, "template") + (empty === 1 ? " has" : " have") + " no text yet, so " + (empty === 1 ? "it is" : "they are") + " not listed."}</p> : null}
            {words.length > 0 ? (
              <Card title="Word templates" subtitle="Convert one first to pick its sections.">
                <div className="list tpl-greyed">
                  {words.map((source) => (
                    <div key={source.id} className="li">
                      <span className="a">
                        <b>{source.name}</b>
                      </span>
                      <ButtonLink size="sm" href={"/setup/templates/" + source.id + "/convert"} aria-label={"Convert " + source.name}>
                        Convert
                      </ButtonLink>
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </>
        }
      >
        <div className="tpl-editor">
          <Card title="Your template" subtitle="Your own copy stays as it is when its source changes. A standard clause changes in every template that uses it, never in a document.">
            <Field label="Name">
              <TextInput value={name} maxLength={200} required placeholder="For example, Bank account and filing" onChange={(event) => setName(event.target.value)} />
            </Field>
            {picks.length === 0 ? <p className="foot-note">Nothing picked yet.</p> : null}
            <div className="list">
              {picks.map((pick, at) => {
                const found = findPiece(sources, pick);
                return found ? (
                  <PickedRow
                    key={pick.templateId + ":" + pick.piece}
                    piece={found.piece}
                    sourceName={found.source.name}
                    mode={pick.mode}
                    canShare={canShare}
                    first={at === 0}
                    last={at === picks.length - 1}
                    onMode={(mode) => setPicks(picks.map((one) => (one === pick ? { ...one, mode } : one)))}
                    onMove={(by) => setPicks(swapPicks(picks, at, by))}
                  />
                ) : null;
              })}
            </div>
            {conflicts.map(({ key, label, ways }) => (
              <Field key={key} label={"“" + label + "” is asked in different ways"}>
                <SelectInput
                  value={ways.find((way) => way.templateIds.includes(answers.get(key) ?? ""))?.templateIds[0] ?? ""}
                  options={[{ value: "", label: "Choose how to ask it" }, ...ways.map((way) => ({ value: way.templateIds[0]!, label: describeFieldType(way.spec) + " (as in " + way.templates.join(", ") + ")" }))]}
                  onChange={(event) => setAnswers(new Map(answers).set(key, event.target.value))}
                />
              </Field>
            ))}
            {lost.length > 0 ? (
              <div className="tpl-lost">
                <b>These references will show as marked blanks</b>
                <ul>
                  {lost.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {offNote ? <p role="note">{offNote}</p> : null}
            {picks.length > 0 ? <p className="foot-note">Page size and category come from the first section&apos;s template. You can change them afterwards.</p> : null}
          </Card>
        </div>
      </SideBySide>
      <div className="tpl-save-row stuck">
        {error ? <p role="alert" className="form-error">{error}</p> : null}
        <span className="tpl-status" role="status">
          {pending ? "Creating…" : status.text}
        </span>
        <Button variant="primary" disabled={!status.ready || pending || created} onClick={create}>
          Create template
        </Button>
      </div>
    </>
  );
}
