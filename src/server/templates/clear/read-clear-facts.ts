import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { ClearFacts } from "@/lib/templates/clear/clear-types";
import { assertMayClear } from "./assert-may-clear";
import { loadClearFacts } from "./load-clear-facts";
import { readWordAgreements } from "./read-word-agreements";

// What the clearing page and the script work out their counts from. Reads only.
export async function readClearFacts(ctx: Ctx): Promise<ClearFacts> {
  await assertMayClear(ctx);
  return loadClearFacts(getScopedDb(ctx), ctx.workspaceId, { wordAgreements: await readWordAgreements(ctx), seesAutomations: await hasPermission(ctx, "automations", "read") });
}
