"use client";

import { useRef, useState } from "react";
import { Button, Card, DateTimeInput, Field, TogglePill } from "@/components/ui";
import { singaporeLocalMoment } from "@/lib/time/singapore-local-moment";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface ClosingSettingsCardProps {
  formId: string;
  acceptingResponses: SettingsTabProps["acceptingResponses"];
  closesAt: SettingsTabProps["closesAt"];
}

// "Closing": the accepting switch and the time the form closes, in Singapore time. The time box keeps its own state, so the
// value is read from its hidden field when saving. Clearing the time remounts the box empty.
export function ClosingSettingsCard({ formId, acceptingResponses, closesAt }: ClosingSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "closing");
  const wrap = useRef<HTMLDivElement>(null);
  const [accepting, setAccepting] = useState(acceptingResponses);
  const [cleared, setCleared] = useState(false);
  const [touched, setTouched] = useState(false);
  const [version, setVersion] = useState(0);
  const [dateError, setDateError] = useState<string | null>(null);
  const initialWire = closesAt ? singaporeLocalMoment(closesAt) : "";
  // The box's hidden field holds "YYYY-MM-DDTHH:mm" (Singapore time) or the text typed when it is unreadable.
  const readWire = (fallback: string): string => wrap.current?.querySelector<HTMLInputElement>('input[name="closesAt"]')?.value ?? fallback;
  const passed = !cleared && closesAt !== null && closesAt.getTime() <= Date.now();
  const dirty = accepting !== acceptingResponses || cleared || touched;
  const reset = () => {
    setAccepting(acceptingResponses);
    setCleared(false);
    setTouched(false);
    setDateError(null);
    setVersion((value) => value + 1);
  };
  const onSave = () => {
    const wire = readWire(cleared ? "" : initialWire);
    const patch: Record<string, unknown> = {};
    if (accepting !== acceptingResponses) patch.acceptingResponses = accepting;
    if (wire !== initialWire) {
      if (wire === "") patch.closesAt = null;
      else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(wire)) patch.closesAt = wire + ":00+08:00";
      else {
        setDateError("Enter a date and time, like 25 Dec 2026 and 14:05.");
        return;
      }
    }
    setDateError(null);
    if (Object.keys(patch).length === 0) return;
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
        <div ref={wrap} className="stack" onChange={() => setTouched(true)}>
          <Field label="Close on">
            <span className="row-center">
              <DateTimeInput key={version} name="closesAt" defaultValue={cleared ? "" : initialWire} />
            </span>
          </Field>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setCleared(true);
              setVersion((value) => value + 1);
            }}
          >
            Clear
          </Button>
        </div>
        <p className="foot-note">Times are in Singapore time.</p>
        {passed ? <p className="foot-note">This time has passed, so the form closes straight away.</p> : null}
        {dateError ? (
          <p className="form-error" role="alert">
            {dateError}
          </p>
        ) : null}
        <SettingsSaveRow pending={pending} dirty={dirty} error={error} onSave={onSave} onReset={reset} />
      </div>
    </Card>
  );
}
