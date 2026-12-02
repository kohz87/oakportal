import type { CommunicationRow } from "../_lib/to-communication-rows";

// The small lines under a logged entry's subject: the channel, direction and summary (cut after a few lines when the summary is long), and on its own
// line who edited it and when, so the end of that note is never the part that gets cut off.
export function CommunicationSubLine({ row }: { row: CommunicationRow }) {
  const first = row.channel + " · " + row.direction + (row.subject ? " · " + row.summary : "");
  return (
    <>
      <span className="clamp-2" title={first}>
        {first}
      </span>
      {row.editedBy ? <span className="comm-edited">{row.editedBy}</span> : null}
    </>
  );
}
