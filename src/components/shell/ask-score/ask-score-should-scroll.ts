export interface AskScoreScrollCheck {
  /** askScoreLatestKey of the turns now. */
  key: string;
  /** The key already scrolled to. */
  seen: string;
  hidden: boolean;
  /** clientHeight of the message area: 0 while the window is minimised or not laid out. */
  height: number;
}

/** Whether to scroll to the newest question now. Not while the window is hidden or has no height, so an answer that arrives meanwhile is still scrolled to when the window comes back. */
export function askScoreShouldScroll({ key, seen, hidden, height }: AskScoreScrollCheck): boolean {
  return key !== "" && key !== seen && !hidden && height > 0;
}
