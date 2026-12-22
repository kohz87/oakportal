"use client";

import type { RuleValues } from "@/server/generation/sections/load-rule-values";
import { loadRuleValuesAction, type RuleValuesInput } from "../actions/load-rule-values-action";
import { useServerValues } from "./use-server-values";

const NONE: RuleValues = {};

// What the sections' rules read from the companies' records and own answers. While it loads the batch must wait. input null: no rule needs
// anything. waiting: the input is not complete yet.
export function useRuleValues(input: RuleValuesInput | null, waiting: boolean): { values: RuleValues; loading: boolean; error: string | null } {
  return useServerValues({ input, waiting, load: loadRuleValuesAction, none: NONE, failed: "The companies' records could not be read to decide the sections: " });
}
