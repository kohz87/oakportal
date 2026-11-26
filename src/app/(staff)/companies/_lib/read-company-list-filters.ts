import type { CompanyListFilters } from "./company-types";
import { firstParam } from "@/lib/url/first-param";
import { parseStageParam } from "./parse-stage-param";

type SearchParams = Record<string, string | string[] | undefined>;

// Reads the list filters from the URL: q (search text), stage, and owner=me.
export function readCompanyListFilters(params: SearchParams): CompanyListFilters {
  const q = (firstParam(params.q) ?? "").trim().slice(0, 100);
  return {
    q,
    stage: parseStageParam(firstParam(params.stage)),
    mine: firstParam(params.owner) === "me",
  };
}
