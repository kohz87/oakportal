"use client";

import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { loadConfigureDetailsAction, type ConfigureDetailsInput } from "../actions/load-configure-details-action";
import { useServerValues } from "./use-server-values";

const NONE: ConfigureDetails = {};

// What each company's record lacks for its documents, and the details of the people picked. It only informs, so nothing waits for
// it. While newer details load, what the records lack stays, but nobody's details do: they may be those of the person picked before.
export function useConfigureDetails(input: ConfigureDetailsInput | null, waiting: boolean): { values: ConfigureDetails; loading: boolean; error: string | null } {
  const found = useServerValues({ input, waiting, load: loadConfigureDetailsAction, none: NONE, failed: "The companies' records could not be checked for missing details: " });
  if (!found.loading) return found;
  return { ...found, values: Object.fromEntries(Object.entries(found.values).map(([companyId, { missing }]) => [companyId, { missing, people: {} }])) };
}
