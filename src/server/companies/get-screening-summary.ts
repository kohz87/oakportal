import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { requirePermission } from "@/lib/permissions/require-permission";

// Somebody with a possible match nobody has decided on (screeningStatus).
const OPEN_MATCH = { some: { isCurrent: true, contact: { deletedAt: null, screenings: { some: { outcome: "POSSIBLE_MATCH", decision: null } } } } } as const;

// For the "Screening and KYC" card: live clients whose last screening found a possible match, or one of whose officers or shareholders has an open one, how many are high risk, and whether
// any client or contact has been screened at all.
export async function getScreeningSummary(ctx: Ctx) {
  await requirePermission(ctx, "companies", "read");
  const scoped = getScopedDb(ctx);
  const [possible, highRiskCount, screened, person] = await Promise.all([
    scoped.company.findMany({
      where: { deletedAt: null, OR: [{ screeningStatus: { equals: "Possible match", mode: "insensitive" } }, { officers: OPEN_MATCH }, { shareholders: OPEN_MATCH }] },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 20,
    }),
    scoped.company.count({ where: { deletedAt: null, riskRating: "HIGH" } }),
    scoped.company.findFirst({ where: { deletedAt: null, screenedAt: { not: null } }, select: { id: true } }),
    scoped.contactScreening.findFirst({ select: { id: true } }),
  ]);
  return { possible, highRiskCount, screened: screened !== null || person !== null };
}
