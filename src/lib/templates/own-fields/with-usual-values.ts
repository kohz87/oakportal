import { ownValue } from "@/lib/own-value";
import type { FieldSpec } from "@/lib/templates/fields/field-spec";

// The answers with the usual one of each field where nobody gave any. own: the answers given for this document alone, where nothing means nothing: somebody took the usual answer out.
// Who is picked, and which fee, is never usual.
export function withUsualValues(values: Readonly<Record<string, string>>, specs: readonly FieldSpec[], own: Readonly<Record<string, string>> = {}): Record<string, string> {
  const filled = specs.flatMap(({ key, type, usual }) => (usual && type !== "person" && type !== "fee" && !Object.hasOwn(own, key) && !ownValue(values, key)?.trim() ? [[key, usual] as const] : []));
  return filled.length === 0 ? { ...values } : { ...values, ...Object.fromEntries(filled) };
}
