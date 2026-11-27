import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// For the "Screening and KYC" card: live clients whose last screening found a possible match, and how many are high risk.
export async function getScreeningSummary(ctx: Ctx) {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const [possible, highRiskCount] = await Promise.all([
    scoped.company.findMany({
      where: { deletedAt: null, screeningStatus: { equals: "Possible match", mode: "insensitive" } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 20,
    }),
    scoped.company.count({ where: { deletedAt: null, riskRating: "HIGH" } }),
  ]);
  return { possible, highRiskCount };
}
