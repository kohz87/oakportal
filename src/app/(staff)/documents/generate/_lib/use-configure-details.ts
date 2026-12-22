"use client";

import type { ConfigureDetails } from "@/server/generation/sources/load-configure-details";
import { loadConfigureDetailsAction, type ConfigureDetailsInput } from "../actions/load-configure-details-action";
import { useServerValues } from "./use-server-values";

const NONE: ConfigureDetails = {};

// What each company's record lacks for its documents, and the details of the people picked. It only informs, so nothing waits for it.
export function useConfigureDetails(input: ConfigureDetailsInput | null, waiting: boolean): { values: ConfigureDetails; loading: boolean; error: string | null } {
  return useServerValues({ input, waiting, load: loadConfigureDetailsAction, none: NONE, failed: "The companies' records could not be checked for missing details: " });
}
