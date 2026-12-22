"use client";

import { useEffect, useState } from "react";
import type { RuleValues } from "@/server/generation/sections/load-rule-values";
import { loadRuleValuesAction, type RuleValuesInput } from "../actions/load-rule-values-action";

const NONE: RuleValues = {};
// Typing an answer that a rule depends on asks once it pauses, not at every letter.
const PAUSE_MS = 300;

// What the sections' rules read from the companies' records and own answers. While newer values load the last ones stay, so the ticks do not
// flicker; loading says they may be out of date, and the batch must wait. input null: no rule needs anything. waiting: the input is not
// complete yet.
export function useRuleValues(input: RuleValuesInput | null, waiting: boolean): { values: RuleValues; loading: boolean; error: string | null } {
  const [loaded, setLoaded] = useState<{ key: string; values: RuleValues; error: string | null } | null>(null);
  const key = input ? JSON.stringify(input) : null;
  useEffect(() => {
    if (!input || key === null || waiting) return;
    let current = true;
    const failed = "The companies' records could not be read to decide the sections: ";
    const timer = setTimeout(() => {
      void loadRuleValuesAction(input)
        .then((result) => {
          if (current) setLoaded({ key, values: result.ok ? result.values : NONE, error: result.ok ? null : failed + result.error });
        })
        .catch(() => {
          if (current) setLoaded({ key, values: NONE, error: failed + "check your connection and try again." });
        });
    }, PAUSE_MS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
    // The key stands for the whole input.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, waiting]);
  if (key === null) return { values: NONE, loading: false, error: null };
  const ready = !waiting && loaded?.key === key;
  return { values: loaded?.values ?? NONE, loading: !ready, error: ready ? loaded.error : null };
}
