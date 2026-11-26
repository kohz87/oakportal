import type { ConnectorType } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";

// The enabled default connector of one type, or null when none is set.
export async function loadDefaultConnector(ctx: Ctx, type: ConnectorType) {
  return getScopedDb(ctx).connector.findFirst({
    where: { type, isDefault: true, status: "ENABLED" },
  });
}
