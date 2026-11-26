// The database name from the URL path, percent-decoded when possible.
export function databaseName(pathname: string): string {
  const raw = pathname.replace(/^\//, "");
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
