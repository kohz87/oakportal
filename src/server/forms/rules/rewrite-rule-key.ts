// Renames every fieldKey in a condition (a group, or a rule in either leaf shape) and returns a copy. Only the fieldKey property
// is renamed: a value that happens to equal the old key stays, and anything not understood is returned as it is.
export function rewriteRuleKey(condition: unknown, oldKey: string, newKey: string): unknown {
  if (Array.isArray(condition)) return condition.map((item) => rewriteRuleKey(item, oldKey, newKey));
  if (!condition || typeof condition !== "object") return condition;
  const out: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(condition)) {
    out[name] = name === "fieldKey" && value === oldKey ? newKey : rewriteRuleKey(value, oldKey, newKey);
  }
  return out;
}
