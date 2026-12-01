import { useEffect, useRef, type RefObject } from "react";
import type { AskScoreTurn } from "@/lib/score/ask-score-turn";
import { askScoreLatestKey } from "./ask-score-latest-key";
import { askScoreScrollTarget } from "./ask-score-scroll-target";
import { askScoreShouldScroll } from "./ask-score-should-scroll";

/** Scrolls the message area to the newest question when the window opens or comes back from minimised, when a question is sent and when its answer arrives. A reload that changes nothing leaves the scroll where the person put it. */
export function useAskScoreScrollLatest(area: RefObject<HTMLElement | null>, turns: readonly AskScoreTurn[], hidden: boolean): void {
  const seen = useRef("");
  const key = askScoreLatestKey(turns);
  useEffect(() => {
    const box = area.current;
    if (!box || !askScoreShouldScroll({ key, seen: seen.current, hidden, height: box.clientHeight })) return;
    seen.current = key;
    const rows = box.querySelectorAll<HTMLElement>(".ask-turn");
    const latest = rows[rows.length - 1];
    if (latest) box.scrollTop = askScoreScrollTarget(box.getBoundingClientRect().top, latest.getBoundingClientRect().top, box.scrollTop);
  }, [area, key, hidden]);
}
