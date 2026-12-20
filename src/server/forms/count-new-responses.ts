import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";
import { Prisma } from "@/generated/prisma/client";
import { newResponsesFrom } from "./new-responses-from";

// Responses still waiting for a person: their status reads New, Flagged or Needs follow-up (Reviewed, Archived and Sent to intake do not wait). Feeds the
// Forms tab badge, so every tab badge counts what is waiting on someone (like envelopes waiting for a signer). One count in the database, no cap.
export async function countNewResponses(ctx: Ctx): Promise<number> {
  await requirePermission(ctx, "forms", "read");
  const rows = await getScopedDb(ctx).$queryRaw<{ n: number }[]>(Prisma.sql`SELECT COUNT(*)::int AS n ${newResponsesFrom(ctx.workspaceId)}`);
  return rows[0]?.n ?? 0;
}
