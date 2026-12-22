import { Card, EmptyState, ListRow } from "@/components/ui";
import { countNoun } from "@/lib/labels/count-noun";
import type { ConversionReport as Report } from "@/lib/templates/oak-doc/to-tiptap/conversion-report-schema";
import { ruleFieldLabel } from "@/lib/templates/sections/rule-field-label";
import { groupNotes } from "../_lib/group-notes";
import { WordsCard } from "./WordsCard";

// What became of a Word template: first whether both print the same words, then what was left out, what changed, and what carried over.
export function ConversionReport({ report }: { report: Report }) {
  const missing = groupNotes(report.notes, "missing");
  const changed = groupNotes(report.notes, "changed");
  return (
    <>
      <WordsCard words={report.words} />
      <Card title="Not carried over" subtitle={missing.length > 0 ? "Decide for each whether the new template needs it." : undefined}>
        {missing.length === 0 ? <EmptyState title="Everything carried over" /> : null}
        <div className="list">
          {missing.map((note) => (
            <ListRow key={note.what} title={note.what} subtitle={note.places} />
          ))}
        </div>
      </Card>
      {changed.length > 0 ? (
        <Card title="Needs your eye" subtitle="These carried over, but not exactly as they were.">
          <div className="list">
            {changed.map((note) => (
              <ListRow key={note.what} title={note.what} subtitle={note.places} />
            ))}
          </div>
        </Card>
      ) : null}
      <Card title="Carried over">
        <div className="list">
          <ListRow title={countNoun(report.fields.length, "field")} subtitle={[...new Set(report.fields.map((field) => ruleFieldLabel(field.key)))].join(", ") || "The Word template has no fields."} />
          <ListRow title={countNoun(report.sections, "section")} subtitle={report.sections === 0 ? "Nothing in it is conditional or repeated, so it is one text." : "Their rules and lists are in the editor."} />
        </div>
      </Card>
    </>
  );
}
