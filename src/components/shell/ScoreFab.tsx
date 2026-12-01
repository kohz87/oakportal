"use client";

export interface ScoreFabProps {
  onOpen: () => void;
  /** False where Score is not connected: the button says so. */
  connected?: boolean;
}

/** Round "Ask Score" button shown while the Score window is hidden. It stays small so it hides little; the words and the shortcut show on hover or focus. Where Score is not connected it is dimmed and says so. */
export function ScoreFab({ onOpen, connected = true }: ScoreFabProps) {
  return (
    <button
      type="button"
      className={connected ? "sfab" : "sfab off"}
      title={connected ? "Ask Score (Ctrl J)" : "Score is not connected in this workspace (Ctrl J)"}
      aria-label={connected ? "Ask Score" : "Ask Score, not connected"}
      onClick={onOpen}
    >
      <span className="smk" aria-hidden="true">
        S
      </span>
      <span className="sfab-l">{connected ? "Ask Score" : "Ask Score (not connected)"}</span>
      <span className="k" aria-hidden="true">
        Ctrl J
      </span>
    </button>
  );
}
