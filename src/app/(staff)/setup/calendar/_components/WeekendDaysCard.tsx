"use client";

import { useState, useTransition } from "react";
import { Button, Card, ChipGroup, ConfirmDialog } from "@/components/ui";
import { parseWeekendDays } from "../_lib/parse-weekend-days";
import { WEEKEND_DAY_OPTIONS } from "../_lib/weekend-day-options";
import { weekendMoveText } from "../_lib/weekend-move-text";
import { previewWeekendDaysAction } from "../actions/preview-weekend-days-action";
import { updateWeekendDaysAction } from "../actions/update-weekend-days-action";

export interface WeekendDaysCardProps {
  calendarId: string;
  calendarName: string;
  revision: number;
  weekendDays: readonly number[];
}

// Weekend days as chips. Choosing changes nothing: "Save weekend days" says how many open deadlines will move and saves only when confirmed.
export function WeekendDaysCard({ calendarId, calendarName, revision, weekendDays }: WeekendDaysCardProps) {
  const [days, setDays] = useState<string[]>(weekendDays.map(String));
  const [saved, setSaved] = useState<string[]>(weekendDays.map(String));
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  // The days the count was worked out for; the save sends exactly these.
  const [previewed, setPreviewed] = useState<string[]>([]);
  // How many open deadlines the save will move; null while the confirmation is closed.
  const [moving, setMoving] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const dirty = parseWeekendDays(days).join() !== parseWeekendDays(saved).join();
  function change(next: string[]) {
    setDays(next);
    setError("");
    setStatus("");
  }
  function ask() {
    setError("");
    setStatus("");
    startTransition(async () => {
      const asked = days;
      const result = await previewWeekendDaysAction(calendarId, parseWeekendDays(asked));
      if (result.ok) {
        setPreviewed(asked);
        setDays(asked);
        setMoving(result.moving);
      } else setError(result.error);
    });
  }
  function cancel() {
    setMoving(null);
    setError("");
  }
  function save() {
    startTransition(async () => {
      const result = await updateWeekendDaysAction(calendarId, parseWeekendDays(previewed));
      if (result.ok) {
        setSaved(previewed);
        setMoving(null);
        setStatus("Saved");
      } else setError(result.error);
    });
  }
  return (
    <Card title="Weekend days" subtitle={calendarName + " · revision " + revision}>
      <div aria-busy={pending}>
        <ChipGroup multiple label="Weekend days" options={WEEKEND_DAY_OPTIONS} value={days} onChange={change} />
      </div>
      <div className="acts">
        <Button variant="primary" size="sm" onClick={ask} disabled={!dirty || days.length === 0 || pending}>
          Save weekend days
        </Button>
      </div>
      <p className="foot-note" role="status">{status}</p>
      <p className="form-error" role="alert">{moving === null ? error : ""}</p>
      <ConfirmDialog
        open={moving !== null}
        title="Save weekend days?"
        confirmLabel="Save and update deadlines"
        pending={pending}
        error={error || null}
        onConfirm={save}
        onCancel={cancel}
      >
        <p>{weekendMoveText(moving ?? 0)}</p>
        <p className="foot-note">Dates changed by hand stay as they are.</p>
      </ConfirmDialog>
    </Card>
  );
}
