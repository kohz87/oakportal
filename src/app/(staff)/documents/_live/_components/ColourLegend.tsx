// What the colours in the text of a document mean, at the end of its toolbar.
export function ColourLegend() {
  return (
    <span className="live-strip-end">
      Orange: to fill in. Green: filled in.
      {/* Only while there is such a line on the page (templates.css). */}
      <span className="live-own-note"> Violet line: your wording.</span>
    </span>
  );
}
