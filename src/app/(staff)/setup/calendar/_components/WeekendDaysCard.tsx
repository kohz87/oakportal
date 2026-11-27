"use client";

import { useState, useTransition } from "react";
import { Card, ChipGroup } from "@/components/ui";
import { parseWeekendDays } from "../_lib/parse-weekend-days";
import { WEEKEND_DAY_OPTIONS } from "../_lib/weekend-day-options";
import { updateWeekendDaysAction } from "../actions/update-weekend-days-action";

export interface WeekendDaysCardProps {
  calendarId: string;
  calendarName: string;
  revision: number;
  weekendDays: readonly number[];
}

// Weekend days as chips. Each change is saved at once; a refused change puts the saved days back.
export function WeekendDaysCard({ calendarId, calendarName, revision, weekendDays }: WeekendDaysCardProps) {
  const [days, setDays] = useState<string[]>(weekendDays.map(String));
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  function change(next: string[]) {
    setDays(next);
    setError("");
    startTransition(async () => {
      const result = await updateWeekendDaysAction(calendarId, parseWeekendDays(next));
      if (!result.ok) {
        setDays(weekendDays.map(String));
        setError(result.error);
      }
    });
  }
  return (
    <Card title="Weekend days" subtitle={calendarName + " · revision " + revision}>
      <div aria-busy={pending}>
        <ChipGroup multiple label="Weekend days" options={WEEKEND_DAY_OPTIONS} value={days} onChange={change} />
      </div>
      <p className="form-error" role="alert">{error}</p>
    </Card>
  );
}
