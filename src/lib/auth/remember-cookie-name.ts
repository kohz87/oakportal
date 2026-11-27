import { sessionCookieName } from "./cookie-secure";

// A marker cookie set beside the session cookie only when the person ticked "Keep me signed in".
export function rememberCookieName(): string {
  return sessionCookieName() + "-keep";
}
