"use client";

import type { WizardRuleValues } from "@/server/generation/sections/load-wizard-rule-values";
import { loadRuleValuesAction, type RuleValuesInput } from "../actions/load-rule-values-action";
import { useServerValues } from "./use-server-values";

const NONE: WizardRuleValues = { values: {}, hidden: {} };

// What the sections' rules read from the companies' records and own answers. While it loads the batch must wait. input null: no rule needs
// anything. waiting: the input is not complete yet. again: a higher number reads the records once more.
export function useRuleValues(input: RuleValuesInput | null, waiting: boolean, again = 0): { values: WizardRuleValues; loading: boolean; error: string | null } {
  return useServerValues({ input, waiting, load: loadRuleValuesAction, none: NONE, failed: "The companies' records could not be read to decide the sections: ", again });
}
