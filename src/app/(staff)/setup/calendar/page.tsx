import type { Metadata } from "next";
import { EmptyState, PageHead } from "@/components/ui";
import { requireCtx } from "@/lib/auth/require-ctx";
import { singaporeParts } from "@/lib/time/singapore-parts";
import { getCalendar } from "@/server/calendar/get-calendar";
import { listCalendars } from "@/server/calendar/list-calendars";
import { AddCalendarDialog } from "./_components/AddCalendarDialog";
import { CalendarPicker } from "./_components/CalendarPicker";
import { HolidayList } from "./_components/HolidayList";
import { ImportHolidaysButton } from "./_components/ImportHolidaysButton";
import { PublicHolidayCard } from "./_components/PublicHolidayCard";
import { WeekendDaysCard } from "./_components/WeekendDaysCard";
import { groupHolidaysByYear } from "./_lib/group-holidays-by-year";
import { pickHolidayYear } from "./_lib/pick-holiday-year";

export const metadata: Metadata = { title: "Business calendar · Oakportal" };

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const ctx = await requireCtx();
  const { calendars } = await listCalendars(ctx);
  const requested = typeof params.calendar === "string" ? params.calendar : undefined;
  const selected = calendars.find((calendar) => calendar.id === requested) ?? calendars[0];
  const head = (
    <PageHead
      title="Business calendar"
      subtitle="Due dates count business days on this calendar"
      actions={
        <>
          {selected ? <ImportHolidaysButton calendarId={selected.id} /> : null}
          <AddCalendarDialog />
        </>
      }
    />
  );
  if (!selected) {
    return (
      <>
        {head}
        <EmptyState title="No business calendar yet" description="Add one to count business days for due dates." />
      </>
    );
  }
  const calendar = await getCalendar(ctx, { calendarId: selected.id });
  const years = groupHolidaysByYear(calendar.holidays);
  const year = pickHolidayYear(
    years.map((group) => group.year),
    typeof params.year === "string" ? params.year : undefined,
    singaporeParts(new Date()).year,
  );
  const shown = years.find((group) => group.year === year)?.holidays ?? [];
  return (
    <>
      {head}
      {calendars.length > 1 ? <CalendarPicker calendars={calendars} selectedId={calendar.id} /> : null}
      <div key={"top-" + calendar.id} className="grid cal-top">
        <PublicHolidayCard calendar={calendar} />
        <WeekendDaysCard calendarId={calendar.id} calendarName={calendar.name} revision={calendar.revision} weekendDays={calendar.weekendDays} />
      </div>
      <HolidayList key={"holidays-" + calendar.id} calendarId={calendar.id} years={years.map((group) => group.year)} year={year} holidays={shown} />
    </>
  );
}
