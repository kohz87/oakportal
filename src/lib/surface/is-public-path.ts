import { PUBLIC_PREFIXES } from "./path-constants";
import { withoutTrailingSlash } from "./without-trailing-slash";

// Paths the public process serves: client pages, certificate checks, Next assets and favicons.
export function isPublicPath(path: string): boolean {
  return (
    withoutTrailingSlash(path) === "/verify" ||
    PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix)) ||
    path.startsWith("/favicon")
  );
}
