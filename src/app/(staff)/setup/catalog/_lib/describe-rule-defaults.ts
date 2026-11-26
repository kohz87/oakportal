// One line for a rule link: whether it starts enabled, and its parameter defaults.
export function describeRuleDefaults(defaults: Readonly<Record<string, unknown>>, enabledByDefault: boolean): string {
  const state = enabledByDefault ? "On by default" : "Off by default";
  const entries = Object.entries(defaults).map(([key, value]) => key + ": " + String(value));
  return entries.length === 0 ? state + " · no parameter defaults" : state + " · " + entries.join(", ");
}
