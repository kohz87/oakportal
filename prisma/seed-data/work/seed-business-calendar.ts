import type { PrismaClient } from "../../../src/generated/prisma/client";
import { dayKeyToDbDate } from "../../../src/lib/deadlines/day-key-to-db-date";
import { SG_PUBLIC_HOLIDAYS, SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF } from "../../../src/lib/deadlines/sg-public-holidays";

const CALENDAR_NAME = "Singapore";
// Neutral label: the id is not verified as the data.gov.sg MOM holidays dataset.
const SOURCE_DATASET_ID = "MOM public holidays page";

// The Singapore business calendar (Saturday and Sunday off) with the MOM public holidays. Idempotent.
export async function seedBusinessCalendar(db: PrismaClient, workspaceId: string): Promise<string> {
  const calendar = await db.businessCalendar.upsert({
    where: { workspaceId_name: { workspaceId, name: CALENDAR_NAME } },
    create: { workspaceId, name: CALENDAR_NAME, jurisdictionCode: "SG", timeZone: "Asia/Singapore", weekendDays: [0, 6] },
    update: {},
  });
  for (const holiday of SG_PUBLIC_HOLIDAYS) {
    const date = dayKeyToDbDate(holiday.date);
    await db.businessHoliday.upsert({
      where: { calendarId_date: { calendarId: calendar.id, date } },
      create: {
        workspaceId,
        calendarId: calendar.id,
        date,
        name: holiday.name,
        isActive: true,
        sourceType: "EXTERNAL",
        sourceProvider: "DATA_GOV_SG_MOM",
        sourceDatasetId: SOURCE_DATASET_ID,
        sourceRecordKey: holiday.date,
        sourceDataAsOf: SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF,
        sourceImportedAt: new Date(),
      },
      update: { name: holiday.name, sourceDataAsOf: SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF },
    });
  }
  return calendar.id;
}
