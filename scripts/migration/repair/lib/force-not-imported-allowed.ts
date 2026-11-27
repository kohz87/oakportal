// --force-not-imported skips the "came from an import" proof. Only a test run on a test database may use it:
// NODE_ENV is "test" and the database name in DATABASE_URL ends in _test.
export function forceNotImportedAllowed(env: Record<string, string | undefined>): boolean {
  if (env.NODE_ENV !== "test" || !env.DATABASE_URL) return false;
  try {
    const name = decodeURIComponent(new URL(env.DATABASE_URL).pathname.replace(/^\//, ""));
    return name.endsWith("_test");
  } catch {
    return false;
  }
}
