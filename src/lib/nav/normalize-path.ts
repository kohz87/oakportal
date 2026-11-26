/** Strips any query or hash and a trailing slash; the root stays "/". */
export function normalizePath(pathname: string): string {
  const bare = pathname.split(/[?#]/)[0] ?? "";
  const trimmed = bare.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
}
