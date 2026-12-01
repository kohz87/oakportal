import { REMEMBER_SESSION_TTL_MS, SESSION_TTL_MS } from "./session-ttl";

// How long a new session lasts: the long time only when the person chose "Keep me signed in".
export function sessionTtlFor(remember: boolean): number {
  return remember ? REMEMBER_SESSION_TTL_MS : SESSION_TTL_MS;
}
