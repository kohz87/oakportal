import { AUTH_PATHS } from "./path-constants";
import { withoutTrailingSlash } from "./without-trailing-slash";

// Sign-in, forgot-password and reset-password pages. They work without a session cookie.
export function isAuthPath(path: string): boolean {
  return AUTH_PATHS.includes(withoutTrailingSlash(path));
}
