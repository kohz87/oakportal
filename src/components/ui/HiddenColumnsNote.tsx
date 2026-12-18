export interface HiddenColumnsNoteProps {
  /** The columns that do not fit (still listed while every column is shown). */
  labels: readonly string[];
  showAll: boolean;
  onToggle: () => void;
}

// Names the columns a table hides to fit its width, and offers to show them all (the table then scrolls sideways).
export function HiddenColumnsNote({ labels, showAll, onToggle }: HiddenColumnsNoteProps) {
  if (labels.length === 0) return null;
  return (
    <p className="foot-note t-hidden-note">
      {showAll ? "Showing all columns. Scroll the table sideways." : `Hidden to fit: ${labels.join(", ")}.`}{" "}
      <button type="button" className="btn sm" onClick={onToggle}>
        {showAll ? "Fit to width" : "Show all columns"}
      </button>
    </p>
  );
}
