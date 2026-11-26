/** Fills dynamic segments such as [id] in a route path with the given params. */
export function fillPath(path: string, params: Record<string, string>): string {
  return path.replace(/\[([^\]]+)\]/g, (_match, key: string) => {
    const value = params[key];
    if (value === undefined) throw new Error(`Missing route param "${key}" for ${path}`);
    return encodeURIComponent(value);
  });
}
