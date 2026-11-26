import { cache } from "react";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { ctxForMembership } from "./ctx-for-membership";
import { readSession } from "./read-session";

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
  if (!ctx) throw new PermissionError("You no longer have access to this workspace.");
  return { ...ctx, sessionId: loaded.session.id, actorName: loaded.user.name };
});
