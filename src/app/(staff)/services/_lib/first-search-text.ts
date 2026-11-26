// The first value of a search param, trimmed and cut to max characters; undefined when blank.
export function first(value: string | string[] | undefined, max: number): string | undefined {
  const text = (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
  return text.length > 0 ? text.slice(0, max) : undefined;
}
