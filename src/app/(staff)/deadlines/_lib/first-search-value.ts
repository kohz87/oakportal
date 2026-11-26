// The first value of a search param, cut to 64 characters; undefined when blank.
export function first(value: string | string[] | undefined): string | undefined {
  const text = Array.isArray(value) ? value[0] : value;
  return text && text.length > 0 ? text.slice(0, 64) : undefined;
}
