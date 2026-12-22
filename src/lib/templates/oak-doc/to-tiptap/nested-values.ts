// "director.name" and "director.address.full" as nested values, the way a template looks them up.
export function nestedValues(values: Readonly<Record<string, string>>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(values)) {
    const keys = path.split(".");
    const last = keys.pop()!;
    let at = out;
    for (const key of keys) at = (typeof at[key] === "object" ? at[key] : (at[key] = {})) as Record<string, unknown>;
    at[last] = value;
  }
  return out;
}
