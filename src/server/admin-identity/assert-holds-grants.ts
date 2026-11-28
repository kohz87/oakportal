// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError } from "@/lib/errors";
import { loadRolePermissions } from "@/lib/permissions/load-role-permissions";

// Nobody can give out, or manage, a permission they do not hold themselves.
export async function assertHoldsGrants(ctx: Ctx, keys: Iterable<string>): Promise<void> {
  const held = await loadRolePermissions(ctx);
  for (const key of keys) {
    if (!held.has(key)) throw new PermissionError("You cannot give or manage permissions you do not hold yourself.");
  }
}
