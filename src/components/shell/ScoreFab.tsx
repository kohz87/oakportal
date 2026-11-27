"use client";

export interface ScoreFabProps {
  onOpen: () => void;
}

/** Floating "Ask Score" pill shown while the Score window is closed. */
export function ScoreFab({ onOpen }: ScoreFabProps) {
  return (
    <button type="button" className="sfab" title="Ask Score" onClick={onOpen}>
      <span className="smk" aria-hidden="true">S</span>
      Ask Score
      <span className="k" aria-hidden="true">Ctrl J</span>
    </button>
  );
}
