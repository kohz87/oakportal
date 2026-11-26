import type { Ctx } from "@/lib/ctx/types";
import { readSystemGrants } from "./system-grant-store";

const NO_GRANTS: ReadonlySet<string> = new Set<string>();

// The permission keys ("resource:action") a system ctx was created with. Empty for every other ctx.
export function systemGrantsOf(ctx: Ctx): ReadonlySet<string> {
  return readSystemGrants(ctx) ?? NO_GRANTS;
}
