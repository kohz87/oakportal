import { ListRow } from "@/components/ui";
import type { TemplateSwitchPlan } from "@/lib/templates/switch/template-switch-types";
import { groupNotes } from "../[id]/convert/_lib/group-notes";
import { wordsTitle } from "../[id]/convert/_lib/words-title";

// What the conversion from Word reported, so nobody turns the template on without having seen it.
export function SwitchReport({ report }: { report: NonNullable<TemplateSwitchPlan["report"]> }) {
  const parts = [
    { title: "Not carried over from Word", notes: groupNotes(report.notes, "missing") },
    { title: "Prints differently from Word", notes: groupNotes(report.notes, "changed") },
  ].filter((part) => part.notes.length > 0);
  return (
    <>
      <section>
        <h3>From the conversion report</h3>
        <p className="mut">{wordsTitle(report.words) + ". This is how it was when it was converted. Later edits are not counted."}</p>
      </section>
      {parts.map((part) => (
        <section key={part.title}>
          <h3>{part.title}</h3>
          <div className="list">
            {part.notes.map((note) => (
              <ListRow key={note.what} title={note.what} subtitle={note.places} />
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
