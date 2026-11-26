import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";

// Companies the signed-in person is assigned to. Null means no company limit: there is no person, no
// assignments yet, or the lookup failed.
export async function myCompanyIds(ctx: Ctx): Promise<string[] | null> {
  const userId = ctx.userId;
  if (userId === null) return null;
  try {
    const rows = await getScopedDb(ctx).userCompanyAssignment.findMany({
      where: { userId },
      select: { companyId: true },
    });
    return rows.length === 0 ? null : rows.map((row) => row.companyId);
  } catch (err) {
    logger.error("home company assignments failed", { message: errorMessage(err) });
    return null;
  }
}
