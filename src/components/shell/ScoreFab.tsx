"use client";

export interface ScoreFabProps {
  onOpen: () => void;
}

/** Round "Ask Score" button shown while the Score window is hidden. It stays small so it hides little; the words and the shortcut show on hover or focus. */
export function ScoreFab({ onOpen }: ScoreFabProps) {
  return (
    <button type="button" className="sfab" title="Ask Score (Ctrl J)" aria-label="Ask Score" onClick={onOpen}>
      <span className="smk" aria-hidden="true">
        S
      </span>
      <span className="sfab-l">Ask Score</span>
      <span className="k" aria-hidden="true">
        Ctrl J
      </span>
    </button>
  );
}
