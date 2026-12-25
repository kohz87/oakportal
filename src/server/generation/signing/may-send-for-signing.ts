import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import { SEND_RIGHTS } from "./send-rights";

// Whether this person is offered "Create envelope in e-signing". Making it checks the same rights again.
export async function maySendForSigning(ctx: Ctx): Promise<boolean> {
  return (await Promise.all(SEND_RIGHTS.map(([module, action]) => hasPermission(ctx, module, action)))).every(Boolean);
}
