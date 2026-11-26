// The first value of a query parameter that may repeat. Search params can repeat; the first value wins.
export function firstParam(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}
