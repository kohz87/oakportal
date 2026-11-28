// Identity admin — raw client sanctioned by CONTRACTS section 2 and eslint.config.mjs
import type { Ctx } from "@/lib/ctx/types";
import { assertHoldsGrants } from "./assert-holds-grants";
import { loadRoleGrantKeys } from "./load-role-grant-keys";

// A person may only manage someone whose role holds no more than they do.
export async function assertHoldsRoleGrants(ctx: Ctx, workspaceId: string, roleId: string): Promise<void> {
  await assertHoldsGrants(ctx, await loadRoleGrantKeys(workspaceId, roleId));
}
