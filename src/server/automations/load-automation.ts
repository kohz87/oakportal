import { getScopedDb } from "@/lib/db/scoped";
import type { Ctx } from "@/lib/ctx/types";
import { NotFoundError } from "@/lib/errors";

// The automation row in this workspace. Archived ones are left out unless asked for (an archived one is not edited or turned on).
export async function loadAutomation(ctx: Ctx, automationId: string, options: { includeArchived?: boolean } = {}) {
  const row = await getScopedDb(ctx).automation.findFirst({
    where: { id: automationId, ...(options.includeArchived ? {} : { deletedAt: null }) },
  });
  if (!row) throw new NotFoundError("Automation not found.");
  return row;
}
