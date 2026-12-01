"use client";

import { useEffect, useState } from "react";
import { askScoreCoversPage } from "./ask-score-covers-page";

/** Whether the open window sits on top of the page right now (maximised, or too narrow to dock); follows resizes, zoom and Maximise. Such a window is modal. */
export function useAskScoreCovers(maximised: boolean): boolean {
  const [covers, setCovers] = useState(false);
  useEffect(() => {
    const update = () => setCovers(askScoreCoversPage());
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [maximised]);
  return covers;
}
