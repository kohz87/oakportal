// The rule code (SG_ANNUAL_RETURN) made from a rule name, so a person never has to invent one. Empty when the name has no letters or digits.
export function deriveRuleCode(name: string): string {
  const parts = name.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  return parts.length === 0 ? "" : ("SG_" + parts.join("_").toUpperCase()).slice(0, 100);
}
