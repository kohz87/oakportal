import { isHttpsOrLoopback } from "@/server/connectors/is-https-or-loopback";

// The origin of the site's own address (APP_URL) when it is one Microsoft accepts as a return address (https, or localhost); otherwise null.
export function appUrlOrigin(appUrl: string | undefined): string | null {
  if (!appUrl || !isHttpsOrLoopback(appUrl)) return null;
  return new URL(appUrl).origin;
}
