// The list of choice entries in a stored options column, untouched: a bare imported list, or the choices of Oakportal's own
// object. Empty for anything else. A write that does not edit the choices carries this over whole.
export function readStoredList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (raw === null || typeof raw !== "object") return [];
  const { choices } = raw as { choices?: unknown };
  return Array.isArray(choices) ? choices : [];
}
