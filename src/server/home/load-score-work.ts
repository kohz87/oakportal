import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { errorMessage } from "@/lib/log/error-message";
import { logger } from "@/lib/log/logger";
import { hasPermission } from "@/lib/permissions/has-permission";
import type { HomeItem } from "./home-item";
import { matchScoreWork } from "./match-score-work";
import { SCORE_JOB_OPEN_HOURS, type ScoreWork } from "./score-work-types";

const HOUR_MS = 3_600_000;

// Score's open jobs and pending agent drafts for the given rows, read with two queries. Only rows with something to
// show are in the result. Agents and a failed read get an empty result; Home never breaks on this.
export async function loadScoreWork(ctx: Ctx, items: readonly HomeItem[], now: Date): Promise<Map<string, ScoreWork>> {
  const result = new Map<string, ScoreWork>();
  if (ctx.actor !== "person" || items.length === 0) return result;
  try {
    const since = new Date(now.getTime() - SCORE_JOB_OPEN_HOURS * HOUR_MS);
    const scoped = getScopedDb(ctx);
    const canReadIntake = await hasPermission(ctx, "intake", "read");
    const [links, proposals] = await Promise.all([
      scoped.scoreJobLink.findMany({
        where: { kind: { not: "ASK_SCORE" }, createdAt: { gte: since } },
        orderBy: { createdAt: "desc" },
        take: 200,
        select: { kind: true, resource: true, resourceId: true, createdAt: true },
      }),
      canReadIntake
        ? scoped.proposal.findMany({
            where: { sourceKind: "AGENT", OR: [{ status: "PENDING" }, { createdAt: { gte: since } }] },
            orderBy: [{ createdAt: "asc" }, { id: "asc" }],
            take: 300,
            select: {
              id: true, status: true, createdAt: true, companyId: true, resourceId: true, resource: true,
              title: true, sourceName: true, changes: true,
            },
          })
        : Promise.resolve([]),
    ]);
    for (const item of items) {
      const work = matchScoreWork(item, links, proposals);
      if (work.openJob || work.draft) result.set(item.id, work);
    }
  } catch (err) {
    logger.error("home score work read failed", { message: errorMessage(err) });
  }
  return result;
}
