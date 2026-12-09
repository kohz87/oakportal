// True when a request path matches a route pattern. ":name" matches one segment; a trailing "*" matches the rest.
export function matchFakeRoute(pattern: string, path: string): boolean {
  const want = pattern.split("/");
  const have = path.split("/");
  for (let i = 0; i < want.length; i++) {
    const part = want[i] ?? "";
    if (part === "*" && i === want.length - 1) return true;
    const given = have[i];
    if (given === undefined) return false;
    if (!part.startsWith(":") && part !== given) return false;
  }
  return want.length === have.length;
}
