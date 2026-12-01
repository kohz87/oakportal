import { cache } from "react";
import { headers } from "next/headers";
import { clientIp } from "@/lib/http/client-ip";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { ctxForMembership } from "./ctx-for-membership";
import { NO_ACCESS_MESSAGE } from "./no-access-message";
import { readSession } from "./read-session";

// Outside a request (a script or test) there are no headers, so no address.
async function requestIp(): Promise<string | undefined> {
  try {
    return clientIp(await headers());
  } catch {
    return undefined;
  }
}

export type RequireCtxOptions = { allowPasswordChange?: boolean };

// Server actions, pages and route handlers call this to get the Ctx for the signed-in person.
// Cached per request, so the layout and the page share one Ctx (call it with no arguments to hit the cache).
export const requireCtx = cache(async (options: RequireCtxOptions = {}): Promise<Ctx> => {
  const loaded = await readSession();
  if (!loaded) throw new PermissionError("Sign in to continue.");
  if (loaded.user.mustChangePassword && !options.allowPasswordChange) {
    throw new PermissionError("Password change required");
  }
  const ctx = await ctxForMembership(loaded.user.id, loaded.session.workspaceId);
  if (!ctx) throw new PermissionError(NO_ACCESS_MESSAGE);
  // The address comes from the socket header server.mjs signs for every request (never a client-sent one), so audit rows name
  // where the request came from. Behind a proxy that is the proxy's address, unless TRUST_PROXY=true makes the forwarded one count.
  return { ...ctx, sessionId: loaded.session.id, actorName: loaded.user.name, ip: await requestIp() };
});
