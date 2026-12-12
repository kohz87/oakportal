"use client";

import { useState } from "react";
import { Button, Card, KeyValue, type KeyValuePair } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { reminderText } from "../_lib/reminder-text";
import { ScheduleDialog } from "./ScheduleDialog";

export interface ScheduleCardProps {
  envelopeId: string;
  expiresAt: Date | null;
  remaining: string;
  lastReminderAt: Date | null;
  nextReminderAt: Date | null;
  every: number | null;
  before: number | null;
  maxCount: number | null;
  /** Links are shared by hand: no reminder emails at all. */
  shared: boolean;
  /** Email is not set up here: no reminder emails are sent. */
  mailOff: boolean;
  canUpdate: boolean;
}

// When the envelope expires, how long is left, and when reminders go. Staff who may update can change the expiry and the
// reminders while the envelope is out.
export function ScheduleCard(props: ScheduleCardProps) {
  const [open, setOpen] = useState(false);
  const { envelopeId, expiresAt, remaining, lastReminderAt, nextReminderAt, every, before, maxCount, shared, mailOff, canUpdate } = props;
  const reminders = !shared && !mailOff;
  const pairs: KeyValuePair[] = [
    ["Expires", expiresAt ? formatDateTimeSgt(expiresAt) : "Never"],
    ["Time left", remaining],
  ];
  if (reminders) {
    pairs.push(
      ["Last reminder", lastReminderAt ? formatDateTimeSgt(lastReminderAt) : "None yet"],
      ["Next reminder", nextReminderAt ? formatDateTimeSgt(nextReminderAt) : "None scheduled"],
      ["Reminders", reminderText(every, maxCount, before, expiresAt !== null)],
    );
  }
  return (
    <Card
      title="Schedule & reminders"
      actions={
        canUpdate ? (
          <Button type="button" size="sm" onClick={() => setOpen(true)}>
            Change
          </Button>
        ) : undefined
      }
    >
      <KeyValue pairs={pairs} />
      {shared ? <p className="foot-note">Manual link: no reminder emails are sent.</p> : null}
      {!shared && mailOff ? <p className="foot-note">Email is not set up here, so no reminder emails are sent.</p> : null}
      {canUpdate ? <p className="foot-note">Changing this sends no email. Emails already sent show the old date.</p> : null}
      {open ? (
        <ScheduleDialog
          envelopeId={envelopeId}
          expiresAt={expiresAt ? expiresAt.toISOString() : null}
          every={every}
          before={before}
          reminders={reminders}
          open
          onClose={() => setOpen(false)}
        />
      ) : null}
    </Card>
  );
}
