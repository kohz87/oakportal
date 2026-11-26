import { ValidationError } from "@/lib/errors";
import { parameterValueMatches } from "./parameter-value-matches";

export type RuleParameter = { key: string; type: string; validation: unknown };

// Every default must name a parameter of the rule and fit that parameter's type. Throws a ValidationError on the first mismatch.
export function validateRuleDefaults(
  ruleId: string,
  defaults: Record<string, unknown>,
  parameters: readonly RuleParameter[],
): void {
  const byKey = new Map(parameters.map((parameter) => [parameter.key, parameter]));
  for (const [key, value] of Object.entries(defaults)) {
    const parameter = byKey.get(key);
    if (!parameter) throw new ValidationError('Unknown parameter default "' + key + '" for deadline rule ' + ruleId + ".");
    if (!parameterValueMatches(parameter, value)) {
      throw new ValidationError('Parameter default "' + key + '" does not match its ' + parameter.type + " definition.");
    }
  }
}
