import { AUTH_PATHS } from "./path-constants";
import { withoutTrailingSlash } from "./without-trailing-slash";

// Sign-in, forgot-password and reset-password pages, and the two Microsoft sign-in routes. They work without a session cookie.
export function isAuthPath(path: string): boolean {
  return AUTH_PATHS.includes(withoutTrailingSlash(path));
}
