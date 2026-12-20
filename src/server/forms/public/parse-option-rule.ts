// Reads the JSON a choice option carries for its show rule. Bad JSON gives null, so the option is left as the server rendered it.
export function parseOptionRule(raw: string | null): { condition: unknown } | null {
  if (raw === null || raw === "") return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? { condition: parsed } : null;
  } catch {
    return null;
  }
}
