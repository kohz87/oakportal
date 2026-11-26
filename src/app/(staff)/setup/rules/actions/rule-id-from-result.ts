// The rule id from a service result. Staff calls return the rule view; agent calls return a proposal row, which has no rule yet.
export function ruleIdFromResult(result: unknown): string | null {
  if (typeof result !== "object" || result === null || !("rule" in result)) return null;
  const rule = result.rule;
  if (typeof rule === "object" && rule !== null && "id" in rule && typeof rule.id === "string") return rule.id;
  return null;
}
