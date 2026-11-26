// Keeps an enum value only if the target enum has it. Anything else becomes null and the caller reports it.
export function pickEnumValue(value: unknown, allowed: ReadonlySet<string>): string | null {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return allowed.has(text) ? text : null;
}
