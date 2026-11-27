// An absolute link back into Oakportal for a path such as /companies/<id>, when APP_URL is set.
export function appLink(path: string): string | undefined {
  const base = process.env.APP_URL;
  if (!base) return undefined;
  try {
    const url = new URL(path, base);
    // Only a link back into this app, never another host.
    return url.origin === new URL(base).origin ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}
