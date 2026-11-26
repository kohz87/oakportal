import { typedParameterValue } from "./typed-parameter-value";

export type ParameterDefinition = { key: string; type: string };

// Turns the raw attach-form fields into typed parameter defaults. Blank fields are left out.
export function parseParameterDefaults(
  parameters: readonly ParameterDefinition[],
  raw: Readonly<Record<string, string>>,
): Record<string, unknown> {
  const defaults: Record<string, unknown> = {};
  for (const parameter of parameters) {
    const text = (raw[parameter.key] ?? "").trim();
    if (text === "") continue;
    defaults[parameter.key] = typedParameterValue(parameter.type, text);
  }
  return defaults;
}
