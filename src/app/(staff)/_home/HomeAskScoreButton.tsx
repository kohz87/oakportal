"use client";

import { openAskScore } from "@/components/shell/open-ask-score";

// The strip's "Ask Score" button: opens the Ask Score window through the shell.
export function HomeAskScoreButton() {
  return (
    <button type="button" className="btn sm sbtn home-ask" onClick={openAskScore}>
      <span className="smk">S</span>
      Ask Score
    </button>
  );
}
