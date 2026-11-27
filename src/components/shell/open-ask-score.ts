import { OPEN_SCORE_EVENT } from "./shell-keys";

/** Opens the Ask Score window from anywhere on the page (the home strip button). The shell listens for the event. */
export function openAskScore(): void {
  window.dispatchEvent(new Event(OPEN_SCORE_EVENT));
}
