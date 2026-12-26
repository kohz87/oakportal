// Above the list of an older template, until it is published as sections: what became sections, what is off or missing, and what prints differently. Nothing to say, nothing there.
export function TurnedNote({ notes }: { notes: readonly string[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="li boxed tpl-turned" role="status">
      <span className="a">
        <b>This template is a list of sections now</b>
        <ul>
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        <span>Documents are made from the version before until you publish it.</span>
      </span>
    </div>
  );
}
