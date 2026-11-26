import type { RuleParameter } from "./validate-rule-defaults";

// A rule parameter as a form needs it: the label to show, whether a value is required, and the choices of an ENUM.
export type RuleParameterDetail = RuleParameter & { label: string; required: boolean };
