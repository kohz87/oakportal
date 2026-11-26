import { Card, KeyValue } from "@/components/ui";
import { SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF } from "@/lib/deadlines/sg-public-holidays";
import type { CalendarDto } from "@/server/calendar/to-calendar-dto";
import { formatDayKey } from "../_lib/format-day-key";
import { ImportHolidaysButton } from "./ImportHolidaysButton";

export interface PublicHolidayCardProps {
  calendar: CalendarDto;
}

// Where the public holidays come from, and how many this calendar holds from that list.
export function PublicHolidayCard({ calendar }: PublicHolidayCardProps) {
  const imported = calendar.holidays.filter((holiday) => holiday.sourceType === "EXTERNAL").length;
  return (
    <Card
      title="Singapore public holidays"
      subtitle="Added from the Ministry of Manpower on data.gov.sg; manual holidays are never changed"
      actions={<ImportHolidaysButton calendarId={calendar.id} />}
    >
      <KeyValue
        pairs={[
          ["Source", "Ministry of Manpower · data.gov.sg"],
          ["Official data updated", formatDayKey(SG_PUBLIC_HOLIDAYS_SOURCE_AS_OF)],
          ["Imported into this calendar", imported === 1 ? "1 day" : imported + " days"],
        ]}
      />
    </Card>
  );
}
