import type { Ctx } from "@/lib/ctx/types";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { BizfileModelChoice } from "@/server/intake/extraction/bizfile-model-choice";

// The model the upload really uses: the one chosen only when the person can update connectors (the only people the form offers
// the choice to); everyone else always gets Auto, whatever the posted form says.
export async function effectiveBizfileModel(ctx: Ctx, chosen: BizfileModelChoice): Promise<BizfileModelChoice> {
  if (chosen === "auto") return "auto";
  return (await hasPermission(ctx, "connectors", "update")) ? chosen : "auto";
}
