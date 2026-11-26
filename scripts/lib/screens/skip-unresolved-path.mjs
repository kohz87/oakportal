import { resolvedIds } from "./resolved-ids.mjs";

// True for a path that needs a record that does not exist in the data (no agreement is seeded), so it is not opened.
export function skipUnresolvedPath(path, signedIn) {
  return signedIn && ((path.startsWith("/money/agreements/") && !resolvedIds.agreement) || (path.startsWith("/preview/request/") && !resolvedIds.request));
}
