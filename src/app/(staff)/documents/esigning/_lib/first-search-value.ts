type RawSearchParams = Record<string, string | string[] | undefined>;

// The first value of a search parameter, or an empty string.
export function firstSearchValue(raw: RawSearchParams, key: string): string {
  const value = raw[key];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}
