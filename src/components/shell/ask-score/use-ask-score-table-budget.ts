import { useLayoutEffect, useState, type RefObject } from "react";
import { askScoreTableBudget } from "./ask-score-table-budget";

// The table budget for the window: undefined normally, and while maximised measured from the panel's own width, which
// follows the browser window, so a resize or a phone turning round redraws the tables as table or stacked rows.
export function useAskScoreTableBudget(panel: RefObject<HTMLElement | null>, maximised: boolean): number | undefined {
  const [width, setWidth] = useState(0);
  // Read before paint, and forget the width on restore, so a table never draws once in the wrong form.
  useLayoutEffect(() => {
    const el = panel.current;
    if (!maximised || !el) return;
    const read = () => setWidth(el.clientWidth);
    read();
    if (typeof ResizeObserver === "undefined") return () => setWidth(0);
    const observer = new ResizeObserver(read);
    observer.observe(el);
    return () => {
      observer.disconnect();
      setWidth(0);
    };
  }, [panel, maximised]);
  return askScoreTableBudget(maximised, width);
}
