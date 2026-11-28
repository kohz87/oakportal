import { Card, KeyValue, Pill } from "@/components/ui";
import { SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF } from "@/lib/deadlines/sg-public-holidays";
import { formatRelativeDateTime } from "@/lib/time/format";
import type { CalendarDto } from "@/server/calendar/to-calendar-dto";
import { formatDayKey } from "@/lib/time/format-day-key";

export interface PublicHolidayCardProps {
  calendar: CalendarDto;
}

// Where the public holidays come from, when they were last checked, and whether this calendar holds them.
export function PublicHolidayCard({ calendar }: PublicHolidayCardProps) {
  const imported = calendar.holidays.filter((holiday) => holiday.sourceType === "EXTERNAL");
  const checked = imported.reduce<Date | null>((latest, holiday) => (holiday.sourceImportedAt && (!latest || holiday.sourceImportedAt > latest) ? holiday.sourceImportedAt : latest), null);
  return (
    <Card
      title="Singapore public holidays"
      subtitle="Added from the Ministry of Manpower public holidays list; manual holidays are never changed"
    >
      <KeyValue
        pairs={[
          ["Source", "Ministry of Manpower public holidays"],
          ["Official data updated", formatDayKey(SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF)],
          ["Last checked", checked ? formatRelativeDateTime(checked) : "Not yet"],
          ["Status", imported.length > 0 ? <Pill key="status" tone="green">Up to date</Pill> : <Pill key="status" tone="amber">Not imported yet</Pill>],
        ]}
      />
    </Card>
  );
}
