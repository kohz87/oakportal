"use client";

import type { CompanySummary } from "@/server/generation/sources/load-company-summaries";
import { loadCompanySummariesAction } from "../actions/load-company-summaries-action";
import { useServerValues } from "./use-server-values";

const NONE: Record<string, CompanySummary> = {};

// The main details of the picked companies, by company, so an answer for a company no longer picked is never shown for another.
export function useCompanySummaries(companyIds: readonly string[]): { values: Record<string, CompanySummary>; loading: boolean; error: string | null } {
  const input = companyIds.length > 0 ? { companyIds: [...companyIds] } : null;
  return useServerValues({ input, waiting: false, load: loadCompanySummariesAction, none: NONE, failed: "The companies' details could not be read: " });
}
