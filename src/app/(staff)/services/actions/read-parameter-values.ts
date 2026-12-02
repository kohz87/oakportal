import { ValidationError } from "@/lib/errors";
import { REAL_DATE_MESSAGE } from "@/lib/validation/date-message";
import { parameterValueMatches } from "@/server/catalog/parameter-value-matches";
import { convertParameterValue } from "./convert-parameter-value";

export type ParameterDefinitionInput = { key: string; type: string; validation: unknown };

// Converts the "param:<key>" fields of the parameter form to typed values. Blank fields are skipped so they keep
// the value already on the service. A value that does not fit its definition is a field error.
export function readParameterValues(formData: FormData, definitions: readonly ParameterDefinitionInput[]): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  const fieldErrors: Record<string, string[]> = {};
  for (const definition of definitions) {
    const raw = formData.get("param:" + definition.key);
    if (typeof raw !== "string" || raw.trim() === "") continue;
    const value = convertParameterValue(definition.type, raw.trim());
    if (value === undefined || !parameterValueMatches(definition, value)) {
      fieldErrors[definition.key] = [definition.type === "DATE" ? REAL_DATE_MESSAGE : "Enter a valid " + definition.type.toLowerCase() + " value."];
      continue;
    }
    values[definition.key] = value;
  }
  if (Object.keys(fieldErrors).length > 0) throw new ValidationError("Some parameters need a valid value.", fieldErrors);
  return values;
}
