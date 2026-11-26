// The tab named in the URL when it is one of the allowed tabs, else the first one.
export function readTab(value: string | string[] | undefined, allowed: readonly string[]): string {
  const tab = Array.isArray(value) ? value[0] : value;
  return tab && allowed.includes(tab) ? tab : allowed[0]!;
}
