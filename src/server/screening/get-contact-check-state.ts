import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { checkState, type CheckState } from "./check-state";
import { withRuns } from "./with-runs";

// Whether a check of this contact is under way, or gave no result last. recordedAt: when their newest result was recorded.
export async function getContactCheckState(ctx: Ctx, contactId: string, recordedAt: string | null): Promise<CheckState> {
  await requirePermission(ctx, "contacts", "read");
  const newest = await getScopedDb(ctx).screeningCheck.findFirst({ where: { contactId }, orderBy: [{ createdAt: "desc" }, { id: "desc" }] });
  return checkState((await withRuns(ctx, newest ? [newest] : []))[0], recordedAt);
}
