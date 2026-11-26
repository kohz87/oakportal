import { formatTokenValue } from "@/lib/templates/format-token-value";
import { lookupPath } from "@/lib/templates/lookup-path";

// Keys with no text in the data, resolved the way the renderer resolves them. A blank value counts as missing.
export function findMissingPlaceholders(keys: readonly string[], data: Readonly<Record<string, unknown>>): string[] {
  const scope = { data: data as Record<string, unknown>, aliases: {} };
  return keys.filter((key) => formatTokenValue(lookupPath(scope, key)) === null);
}
