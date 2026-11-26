// Reads one trimmed form value as its parameter type; undefined when it cannot be read.
export function convertParameterValue(type: string, raw: string): unknown {
  if (type === "INTEGER" || type === "DECIMAL") return Number(raw);
  if (type === "BOOLEAN") return raw === "true" ? true : raw === "false" ? false : undefined;
  return raw;
}
