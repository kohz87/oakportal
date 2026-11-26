import { isBlank } from "./is-blank";

export type ParameterDefinitionLite = { key: string; isRequired: boolean; defaultValue: unknown };
export type ParameterProvenance = "STAFF" | "VARIANT" | "DEFAULT";
export type ResolvedParameters = {
  values: Record<string, unknown>;
  provenance: Record<string, ParameterProvenance>;
  missing: string[];
};

// Precedence per parameter: explicit value, then the variant default, then the definition default.
// Only keys with a definition are kept. A required key with no value is reported in missing.
export function resolveParameterValues(
  definitions: ParameterDefinitionLite[],
  variantDefaults: unknown,
  explicit: Record<string, unknown>,
): ResolvedParameters {
  const defaults: Record<string, unknown> =
    typeof variantDefaults === "object" && variantDefaults !== null ? (variantDefaults as Record<string, unknown>) : {};
  const values: Record<string, unknown> = {};
  const provenance: Record<string, ParameterProvenance> = {};
  const missing: string[] = [];
  for (const def of definitions) {
    let value: unknown;
    let source: ParameterProvenance | null = null;
    if (Object.prototype.hasOwnProperty.call(explicit, def.key)) {
      value = explicit[def.key];
      source = "STAFF";
    } else if (defaults[def.key] !== undefined) {
      value = defaults[def.key];
      source = "VARIANT";
    } else if (def.defaultValue !== undefined && def.defaultValue !== null) {
      value = def.defaultValue;
      source = "DEFAULT";
    }
    if (source !== null) provenance[def.key] = source;
    if (value !== undefined) values[def.key] = value;
    if (def.isRequired && isBlank(value)) missing.push(def.key);
  }
  return { values, provenance, missing };
}
