import type { SendProblem } from "../actions/send-problem";

export interface FieldToolsNotesProps {
  // One line for each page where fields overlap.
  overlaps: { message: string }[];
  problems: SendProblem[];
}

// The lines of step 3 that come and go on their own: overlaps (they change while a field is dragged) and server problems (after a save). A card of their own, after the field tools: on an
// upright tablet the tools sit above the page and these stay under it, so a line that appears while a field is dragged never moves the page.
export function FieldToolsNotes({ overlaps, problems }: FieldToolsNotesProps) {
  // The tabs and signer chips already show a missing signature, so those server problems are not repeated here.
  const shown = problems.filter((problem) => problem.code !== "SIGNATURE_MISSING" && problem.code !== "DOCUMENT_WITHOUT_SIGNER");
  if (overlaps.length === 0 && shown.length === 0) return null;
  return (
    <section className="card esg-field-notes" aria-label="Field notes">
      {overlaps.map((note) => (
        <p key={note.message} className="foot-note esg-amber">
          {note.message}
        </p>
      ))}
      {shown.map((problem, index) => (
        <p key={problem.code + index} className="foot-note esg-amber">
          {problem.message}
        </p>
      ))}
    </section>
  );
}
