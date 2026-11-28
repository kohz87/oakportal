import { db } from "@/lib/db/client";

// The deadline of the cycle with this period key (for example "FY2025-12-31"), or null.
export async function deadlineOfPeriod(clientServiceId: string, periodKey: string) {
  return db.deadlineOccurrence.findFirst({ where: { clientServiceId, cycle: { periodKey } } });
}
