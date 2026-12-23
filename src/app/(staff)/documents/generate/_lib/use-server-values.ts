"use client";

import { useEffect, useState } from "react";
import type { ActionResult } from "../../../_shared/action-result";

// Typing an answer that the values depend on asks once it pauses, not at every letter.
const PAUSE_MS = 300;

// Values the server works out from what is chosen on the page. While newer ones load the last ones stay, so the page does not flicker; loading
// says they may be out of date. input null: nothing is needed. waiting: the input is not complete yet. failed: how the message starts when they
// cannot be read. again: a higher number asks once more for the same.
export function useServerValues<Input, Values extends object>(options: {
  input: Input | null;
  waiting: boolean;
  load: (input: Input) => Promise<ActionResult<{ values: Values }>>;
  none: Values;
  failed: string;
  again?: number;
}): { values: Values; loading: boolean; error: string | null } {
  const { input, waiting, load, none, failed, again = 0 } = options;
  const [loaded, setLoaded] = useState<{ key: string; values: Values; error: string | null } | null>(null);
  const key = input ? JSON.stringify(input) + "#" + again : null;
  useEffect(() => {
    if (!input || key === null || waiting) return;
    let current = true;
    const timer = setTimeout(() => {
      void load(input)
        .then((result) => {
          if (current) setLoaded({ key, values: result.ok ? result.values : none, error: result.ok ? null : failed + result.error });
        })
        .catch(() => {
          if (current) setLoaded({ key, values: none, error: failed + "check your connection and try again." });
        });
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // The key stands for the whole input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, waiting]);
  if (key === null) return { values: none, loading: false, error: null };
  const ready = !waiting && loaded?.key === key;
  return { values: loaded?.values ?? none, loading: !ready, error: ready ? loaded.error : null };
}
