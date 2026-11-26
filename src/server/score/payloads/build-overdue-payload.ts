import type { Ctx } from "@/lib/ctx/types";
import type { TriggerPayload } from "@/lib/score/build-trigger-body";
import { listDeadlines } from "@/server/deadlines/list-deadlines";
import { appLink } from "../app-link";

// Open deadlines due before today, earliest first (at most 25 lines).
export async function buildOverduePayload(ctx: Ctx): Promise<TriggerPayload> {
  const page = await listDeadlines(ctx, { overdue: true, page: 1, limit: 25 });
  return {
    ref: "Overdue deadlines",
    title: String(page.total) + " overdue deadline" + (page.total === 1 ? "" : "s"),
    link: appLink("/deadlines"),
    details: page.rows.map((row) => {
      const who = row.companyName ?? "No company";
      const service = row.serviceName ?? "Service";
      return who + " · " + service + " · due " + String(row.dueDay);
    }),
  };
}
