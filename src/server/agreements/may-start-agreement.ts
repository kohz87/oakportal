import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";

// Whether this person may start a service agreement in Money.
export function mayStartAgreement(ctx: Ctx): Promise<boolean> {
  return hasPermission(ctx, "billing", "create");
}
