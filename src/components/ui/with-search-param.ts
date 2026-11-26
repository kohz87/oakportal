// Returns the query string with one parameter set, or removed when the value is null or blank.
// Every other parameter keeps its place and value.
export function withSearchParam(search: string, key: string, value: string | null): string {
  const params = new URLSearchParams(search);
  const trimmed = value?.trim() ?? "";
  if (trimmed === "") params.delete(key);
  else params.set(key, trimmed);
  return params.toString();
}
