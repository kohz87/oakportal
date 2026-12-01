import { useState } from "react";
import { ASK_SCORE_MAXIMISED_KEY as KEY } from "./ask-score-layout";

// Whether the Ask Score window is maximised, kept for the browser session so closing and reopening it keeps the size. The
// window only mounts after a click, never on the server, so reading storage while starting cannot mismatch the page.
// Storage can be missing or refuse (private mode, a full quota, blocked cookies); the window then just forgets the choice.
export function useAskScoreMaximised(): [boolean, () => void] {
  const [maximised, setMaximised] = useState(() => {
    try {
      return sessionStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });
  const toggle = () => {
    try {
      if (maximised) sessionStorage.removeItem(KEY);
      else sessionStorage.setItem(KEY, "1");
    } catch {
      // Nothing to do: the choice still holds until the window closes.
    }
    setMaximised(!maximised);
  };
  return [maximised, toggle];
}
