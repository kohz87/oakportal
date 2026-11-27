import type { PrismaClient } from "../../../src/generated/prisma/client";

// Row counts of everything the starter set can add, deleted and archived rows included, so a before and after comparison shows
// whether a run added anything.
export async function countStarterRows(db: PrismaClient, workspaceId: string): Promise<number[]> {
  const where = { workspaceId };
  return Promise.all([
    db.businessCalendar.count({ where }),
    db.businessHoliday.count({ where }),
    db.deadlineRule.count({ where }),
    db.serviceFamily.count({ where }),
    db.serviceVariant.count({ where }),
    db.serviceVariantDeadlineRule.count({ where }),
    db.chartOfAccount.count({ where }),
    db.taskPipeline.count({ where }),
  ]);
}
