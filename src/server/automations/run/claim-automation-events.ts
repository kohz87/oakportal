import { randomUUID } from "node:crypto";
import type { AutomationEvent } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { AUTOMATION_LEASE_MS, EVENT_BATCH_SIZE } from "./automation-run-constants";
import { laterOfNow } from "./later-of-now";
import { sendWornOutEventsToSkipped } from "./send-worn-out-events-to-skipped";
import { takeableEventWhere } from "./takeable-event-where";

// Takes up to `limit` due events for this worker. Each is taken with one conditional update (a new claimToken and a lease; a try is counted)
// and read back by its token, so two workers never hold the same event.
export async function claimAutomationEvents(ctx: Ctx, now: Date, limit: number = EVENT_BATCH_SIZE): Promise<AutomationEvent[]> {
  const scoped = getScopedDb(ctx);
  await sendWornOutEventsToSkipped(ctx, now);
  const due = await scoped.automationEvent.findMany({ where: takeableEventWhere(now), orderBy: { availableAt: "asc" }, take: limit, select: { id: true } });
  const claimed: AutomationEvent[] = [];
  for (const { id } of due) {
    const claimToken = randomUUID();
    const taken = await scoped.automationEvent.updateMany({
      where: { id, ...takeableEventWhere(now) },
      data: { status: "PROCESSING", claimToken, leaseExpiresAt: new Date(laterOfNow(now).getTime() + AUTOMATION_LEASE_MS), attempts: { increment: 1 } },
    });
    if (taken.count !== 1) continue;
    const row = await scoped.automationEvent.findFirst({ where: { id, claimToken } });
    if (row) claimed.push(row);
  }
  return claimed;
}
