import type { Ctx } from "@/lib/ctx/types";
import { ctxForMembership } from "@/lib/auth/ctx-for-membership";
import { db } from "@/lib/db/client";
import { firstActiveCtx } from "./first-active-ctx";

// The workspace the person used last, as a Ctx. Each sign-in makes a Session row and switching workspace updates the current
// row, so the newest rows say where the person was working (rows outlive sign-out for 30 days). A workspace they can no longer
// open (suspended, left) is skipped; with no usable row the oldest active membership is used, as for a first sign-in.
export async function lastUsedCtx(userId: string): Promise<Ctx | null> {
  const recent = await db.session.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { workspaceId: true },
  });
  for (const workspaceId of new Set(recent.map((row) => row.workspaceId))) {
    const ctx = await ctxForMembership(userId, workspaceId);
    if (ctx) return ctx;
  }
  return firstActiveCtx(userId);
}
