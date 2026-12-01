import { ASK_SCORE_DOCK_MIN_WIDTH, ASK_SCORE_MAXIMISED_KEY } from "./ask-score-layout";

/** True when the open Ask Score window sits on top of the page (maximised, or too little room to dock beside it), so it should step aside when the page changes. */
export function askScoreCoversPage(): boolean {
  try {
    if (sessionStorage.getItem(ASK_SCORE_MAXIMISED_KEY) === "1") return true;
  } catch {
    // Storage blocked: fall through to the width check.
  }
  return typeof window.matchMedia === "function" && window.matchMedia("(max-width: " + (ASK_SCORE_DOCK_MIN_WIDTH - 1) + "px)").matches;
}
