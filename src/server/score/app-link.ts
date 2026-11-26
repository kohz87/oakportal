// An absolute link back into Oakportal for a path such as /companies/<id>, when APP_URL is set.
export function appLink(path: string): string | undefined {
  const base = process.env.APP_URL;
  if (!base) return undefined;
  try {
    return new URL(path, base).toString();
  } catch {
    return undefined;
  }
}
