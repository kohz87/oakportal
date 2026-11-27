// Postgres text form of an array of enum labels, which pg hands back unparsed (its array parser only knows built-in types).
export function encodePgArrayLiteral(values: unknown[]): string {
  const items = values.map((value) => {
    if (value === null || value === undefined) return "NULL";
    const text = String(value);
    const needsQuotes = text === "" || /["\\{},\s]/.test(text) || text.toUpperCase() === "NULL";
    return needsQuotes ? '"' + text.replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"' : text;
  });
  return "{" + items.join(",") + "}";
}
