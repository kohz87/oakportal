import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The workspace's SSIC codes as a list: value is the code, label is "code - description". Archived codes are left out.
export async function loadSsicOptionList(ctx: Ctx): Promise<{ value: string; label: string }[]> {
  const rows = await getScopedDb(ctx).ssicCode.findMany({
    where: { archivedAt: null },
    orderBy: { code: "asc" },
    select: { code: true, description: true },
  });
  return rows.map((row) => ({ value: row.code, label: row.code + " - " + row.description }));
}
