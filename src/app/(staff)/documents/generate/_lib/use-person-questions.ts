"use client";

import { useEffect, useState } from "react";
import type { PersonQuestionSection } from "@/server/generation/person-answers/person-question-types";
import { loadPersonQuestionsAction } from "../actions/load-person-questions-action";

const NONE: PersonQuestionSection[] = [];

// The per-person questions the chosen Word templates ask, loaded again whenever the chosen templates or companies change. Empty while
// loading (again, a higher number, reads them once more and keeps the last ones until then), and when no template asks any. error says so when they could not be loaded (the batch must not be generated then).
export function usePersonQuestions(templateIds: readonly string[], companyIds: readonly string[], again = 0): { sections: PersonQuestionSection[]; loading: boolean; error: string | null } {
  const [loaded, setLoaded] = useState<{ key: string; lists: string; sections: PersonQuestionSection[]; error: string | null } | null>(null);
  const lists = templateIds.join(",") + "|" + companyIds.join(",");
  const key = lists + "#" + again;
  useEffect(() => {
    if (templateIds.length === 0 || companyIds.length === 0) return;
    let current = true;
    void loadPersonQuestionsAction({ templateIds: [...templateIds], companyIds: [...companyIds] })
      .then((result) => {
        if (current) setLoaded({ key, lists, sections: result.ok ? result.sections : [], error: result.ok ? null : "The questions about people could not be loaded: " + result.error });
      })
      .catch(() => {
        if (current) setLoaded({ key, lists, sections: [], error: "The questions about people could not be loaded. Check your connection and try again." });
      });
    return () => {
      current = false;
    };
    // The key stands for both lists.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const ready = loaded?.key === key;
  return { sections: loaded?.lists === lists ? loaded.sections : NONE, loading: templateIds.length > 0 && companyIds.length > 0 && !ready, error: ready ? loaded.error : null };
}
