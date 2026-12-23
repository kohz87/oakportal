"use client";

import { useState } from "react";
import { Button, Card, ConfirmDialog, DateTimeInput, Field, TogglePill } from "@/components/ui";
import { formatDateTime } from "@/lib/time/format-date-time";
import { singaporeLocalMoment } from "@/lib/time/singapore-local-moment";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface ClosingSettingsCardProps {
  formId: string;
  acceptingResponses: SettingsTabProps["acceptingResponses"];
  closesAt: SettingsTabProps["closesAt"];
}

// The shape the box posts for a day and time it could read.
const WIRE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

// "Closing": the accepting switch and the time the form closes, in Singapore time. The time box keeps its own state
// and tells the card what it would post. Clearing the time remounts the box empty. A time that has passed closes a live form at once
// (a day with no time is 00:00, so today has always passed): the card says so while it is only in the box, and saving it asks first.
// For the same reason the date box has no Today button here.
export function ClosingSettingsCard({ formId, acceptingResponses, closesAt }: ClosingSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "closing");
  const [accepting, setAccepting] = useState(acceptingResponses);
  const [cleared, setCleared] = useState(false);
  const [touched, setTouched] = useState(false);
  const [version, setVersion] = useState(0);
  const [dateError, setDateError] = useState<string | null>(null);
  const initialWire = closesAt ? singaporeLocalMoment(closesAt) : "";
  // What the box holds: "YYYY-MM-DDTHH:mm" (Singapore time), "" when empty, or the text typed when it is unreadable.
  const [wire, setWire] = useState(initialWire);
  const [asking, setAsking] = useState(false);
  const read = WIRE.test(wire) ? new Date(wire + ":00+08:00") : null;
  // A time like 25:99 has the shape but is no moment.
  const typedMoment = read && !Number.isNaN(read.getTime()) ? read : null;
  const moment = wire === initialWire ? closesAt : typedMoment;
  const passed = moment !== null && moment.getTime() <= Date.now();
  const dirty = accepting !== acceptingResponses || cleared || touched;
  const reset = () => {
    setAccepting(acceptingResponses);
    setCleared(false);
    setTouched(false);
    setDateError(null);
    setWire(initialWire);
    setVersion((value) => value + 1);
  };
  const onSave = (confirmed: boolean) => {
    setAsking(false);
    const patch: Record<string, unknown> = {};
    if (accepting !== acceptingResponses) patch.acceptingResponses = accepting;
    if (wire !== initialWire) {
      if (wire === "") patch.closesAt = null;
      else if (typedMoment) patch.closesAt = wire + ":00+08:00";
      else {
        setDateError("Enter a date and time, like 25 Dec 2026 and 14:05.");
        return;
      }
    }
    setDateError(null);
    if (Object.keys(patch).length === 0) return;
    // Read again at the press: the time may have come while the card was open.
    if (patch.closesAt && typedMoment && typedMoment.getTime() <= Date.now() && !confirmed) {
      setAsking(true);
      return;
    }
    // Saved: the box and the switch are the stored values now, so the card is no longer "changed".
    save(patch, undefined, () => {
      setTouched(false);
      setCleared(false);
    });
  };
  return (
    <Card title="Closing" subtitle="When the form stops taking answers">
      <div className="stack">
        <TogglePill label="Accepting responses" checked={accepting} onChange={setAccepting} />
        <div className="stack" onChange={() => setTouched(true)}>
          <Field label="Close on">
            <span className="row-center">
              <DateTimeInput key={version} name="closesAt" defaultValue={cleared ? "" : initialWire} todayShortcut={false} onWireChange={setWire} />
            </span>
          </Field>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCleared(true);
              setWire("");
              setVersion((value) => value + 1);
            }}
          >
            Clear
          </Button>
        </div>
        <p className="foot-note">Times are in Singapore time.</p>
        {passed && moment ? (
          <p className="foot-note" role="status">
            {wire === initialWire ? "This time has passed, so the form closes straight away." : formatDateTime(moment) + " has passed, so the form closes as soon as you save."}
          </p>
        ) : null}
        {dateError ? (
          <p className="form-error" role="alert">
            {dateError}
          </p>
        ) : null}
        <SettingsSaveRow pending={pending} dirty={dirty} error={error} onSave={() => onSave(false)} onReset={reset} />
      </div>
      <ConfirmDialog open={asking} title="Close this form now?" confirmLabel="Save and close the form" danger onConfirm={() => onSave(true)} onCancel={() => setAsking(false)}>
        <p>{typedMoment ? formatDateTime(typedMoment) : "This time"} has passed. Once saved, the form takes no more answers.</p>
      </ConfirmDialog>
    </Card>
  );
}
