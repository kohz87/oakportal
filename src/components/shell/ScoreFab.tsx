"use client";

export interface ScoreFabProps {
  onOpen: () => void;
}

/** Floating "Ask Score" pill shown while the Score window is closed. */
export function ScoreFab({ onOpen }: ScoreFabProps) {
  return (
    <button type="button" className="sfab" aria-label="Ask Score" title="Ask Score" onClick={onOpen}>
      <span className="smk">S</span>
      Ask Score
      <span className="k">Ctrl J</span>
    </button>
  );
}
