"use client";

import { useEffect, useState } from "react";
import type { CompanySource } from "@/lib/templates/company-answers/company-answer-types";
import { loadCompanySourcesAction } from "../actions/load-company-sources-action";

const NONE: CompanySource[] = [];

// The people and fees of the chosen companies, loaded again whenever the templates or companies change, and only when a question asks for
// them (asked). Empty while loading. error says so when they could not be loaded (the batch must not be generated then).
export function useCompanySources(asked: boolean, templateIds: readonly string[], companyIds: readonly string[], templateVersions: Readonly<Record<string, number>> = {}): { sources: CompanySource[]; loading: boolean; error: string | null } {
  const [loaded, setLoaded] = useState<{ key: string; sources: CompanySource[]; error: string | null } | null>(null);
  const wanted = asked && templateIds.length > 0 && companyIds.length > 0;
  const key = templateIds.join(",") + "|" + companyIds.join(",");
  useEffect(() => {
    if (!wanted) return;
    let current = true;
    void loadCompanySourcesAction({ templateIds: [...templateIds], companyIds: [...companyIds], templateVersions })
      .then((result) => {
        if (current) setLoaded({ key, sources: result.ok ? result.sources : NONE, error: result.ok ? null : "The companies' people and fees could not be loaded: " + result.error });
      })
      .catch(() => {
        if (current) setLoaded({ key, sources: NONE, error: "The companies' people and fees could not be loaded. Check your connection and try again." });
      });
    return () => {
      current = false;
    };
    // The key stands for both lists; a version never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wanted, key]);
  const ready = wanted && loaded?.key === key;
  return { sources: ready ? loaded.sources : NONE, loading: wanted && !ready, error: ready ? loaded.error : null };
}
