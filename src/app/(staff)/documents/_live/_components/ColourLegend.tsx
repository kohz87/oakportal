// What the colours in the text of a document mean. typed: the text is on the page and can be typed in.
export function ColourLegend({ typed }: { typed: boolean }) {
  return (
    <span className="live-strip-end">
      Orange: to fill in. Green: filled in.
      {/* Only while there is such a line on the page (templates.css). */}
      {typed ? <span className="live-own-note"> Violet line: your wording.</span> : null}
    </span>
  );
}
