import type { Ctx } from "@/lib/ctx/types";
import { requirePermission } from "@/lib/permissions/require-permission";
import { SEND_RIGHTS } from "./send-rights";

// Refuses somebody who could not finish sending a batch for signing, before anything of it is done.
export async function requireSendRights(ctx: Ctx): Promise<void> {
  for (const [module, action] of SEND_RIGHTS) await requirePermission(ctx, module, action);
}
