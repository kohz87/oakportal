import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// For the "Screening and KYC" card: live clients whose last screening found a possible match, how many are high risk, and whether
// any live client has been screened at all.
export async function getScreeningSummary(ctx: Ctx) {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const [possible, highRiskCount, screened] = await Promise.all([
    scoped.company.findMany({
      where: { deletedAt: null, screeningStatus: { equals: "Possible match", mode: "insensitive" } },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 20,
    }),
    scoped.company.count({ where: { deletedAt: null, riskRating: "HIGH" } }),
    scoped.company.findFirst({ where: { deletedAt: null, screenedAt: { not: null } }, select: { id: true } }),
  ]);
  return { possible, highRiskCount, screened: screened !== null };
}
