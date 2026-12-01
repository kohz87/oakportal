"use client";

import { OPEN_SCORE_EVENT } from "./shell-keys";

export interface ScoreTopButtonProps {
  /** False where Score is not connected: the button says so. */
  connected: boolean;
}

/** The Ask Score button in the top bar. It shows on phones and narrow windows only (CSS), where it replaces the round button that would float over the page. It opens the window through a window event. */
export function ScoreTopButton({ connected }: ScoreTopButtonProps) {
  return (
    <button
      type="button"
      className={connected ? "iconbtn top-score" : "iconbtn top-score off"}
      aria-label={connected ? "Ask Score" : "Ask Score, not connected"}
      title={connected ? "Ask Score (Ctrl J)" : "Score is not connected in this workspace (Ctrl J)"}
      onClick={() => window.dispatchEvent(new Event(OPEN_SCORE_EVENT))}
    >
      <span className="smk sm" aria-hidden="true">
        S
      </span>
    </button>
  );
}
