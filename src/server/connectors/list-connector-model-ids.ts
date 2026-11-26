import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The model ids set up for one connector, in the ctx workspace.
export async function listConnectorModelIds(ctx: Ctx, connectorId: string): Promise<string[]> {
  const rows = await getScopedDb(ctx).connectorModelConfig.findMany({
    where: { connectorId },
    select: { modelId: true },
    orderBy: { modelId: "asc" },
  });
  return rows.map((row) => row.modelId);
}
