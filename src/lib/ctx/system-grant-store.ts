import type { Ctx } from "@/lib/ctx/types";

// Permission keys ("resource:action") granted to a system ctx. The map is module-private: only makeSystemCtx
// writes to it (through setSystemGrants) and only systemGrantsOf reads it. A spread copy of a ctx is a new
// object, so it has no entry and no grants.
const grantsByCtx = new WeakMap<Ctx, ReadonlySet<string>>();

// Stores a copy of the grants, so later changes to the caller's set do not reach the ctx.
export function setSystemGrants(ctx: Ctx, grants: ReadonlySet<string>): void {
  grantsByCtx.set(ctx, new Set(grants));
}

// Returns the stored grants, or undefined when the ctx has none. Use systemGrantsOf, which never returns undefined.
export function readSystemGrants(ctx: Ctx): ReadonlySet<string> | undefined {
  return grantsByCtx.get(ctx);
}
