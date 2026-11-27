"use client";

import Link from "next/link";
import { MoreMenu } from "@/components/ui";
import { calendarHref } from "../_lib/calendar-href";

export interface YearChipsProps {
  calendarId: string;
  years: readonly number[];
  selected: number | undefined;
}

// The other holiday years, one link each in the Named holidays card's "…" menu, so one year shows at a time and the card
// keeps the mockup's look. Nothing shows when the calendar has no other year.
export function YearChips({ calendarId, years, selected }: YearChipsProps) {
  const others = years.filter((year) => year !== selected);
  if (others.length === 0) return null;
  return (
    <MoreMenu label="More holiday years">
      {(close) =>
        others.map((year) => (
          <Link key={year} href={calendarHref(calendarId, year)} onClick={close}>
            Show {year}
          </Link>
        ))
      }
    </MoreMenu>
  );
}
