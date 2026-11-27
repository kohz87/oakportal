import Link from "next/link";
import { calendarHref } from "../_lib/calendar-href";

export interface YearChipsProps {
  calendarId: string;
  years: readonly number[];
  selected: number | undefined;
}

// The other holiday years as quiet links under the list, so one year shows at a time and the card keeps the mockup's look.
export function YearChips({ calendarId, years, selected }: YearChipsProps) {
  const others = years.filter((year) => year !== selected);
  if (others.length === 0) return null;
  return (
    <p className="foot-note" role="group" aria-label="Holiday year">
      Other years:{" "}
      {others.map((year, index) => (
        <span key={year}>
          {index > 0 ? ", " : ""}
          <Link href={calendarHref(calendarId, year)}>{year}</Link>
        </span>
      ))}
    </p>
  );
}
