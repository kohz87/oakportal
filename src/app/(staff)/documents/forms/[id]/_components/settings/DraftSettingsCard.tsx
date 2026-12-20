"use client";

import { useState } from "react";
import { Card, Field, TextInput, TogglePill } from "@/components/ui";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface DraftSettingsCardProps {
  formId: string;
  saveAndContinue: SettingsTabProps["saveAndContinue"];
  autoDeleteDays: SettingsTabProps["autoDeleteDays"];
}

// "Saved drafts": whether a client can save an unfinished answer and come back, and how long it is kept. The days box is
// off while saving is off. Both are saved together, so the drafts flag and the save-later key stay in step.
export function DraftSettingsCard({ formId, saveAndContinue, autoDeleteDays }: DraftSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "drafts");
  const [on, setOn] = useState(saveAndContinue);
  const [days, setDays] = useState(String(autoDeleteDays));
  const whole = /^\d{1,3}$/.test(days.trim()) ? Number(days.trim()) : null;
  const daysValid = whole !== null && whole >= 1 && whole <= 365;
  const dirty = on !== saveAndContinue || days.trim() !== String(autoDeleteDays);
  const reset = () => {
    setOn(saveAndContinue);
    setDays(String(autoDeleteDays));
  };
  const onSave = () => {
    if (!daysValid || whole === null) return;
    save({ drafts: { enabled: on, autoDeleteDays: whole } });
  };
  return (
    <Card title="Saved drafts" subtitle="Unfinished answers a client can come back to">
      <div className="stack">
        <TogglePill label="Clients can save and come back" checked={on} onChange={setOn} />
        <Field label="Delete saved answers after (days)">
          <TextInput
            type="number"
            inputMode="numeric"
            min={1}
            max={365}
            step={1}
            value={days}
            disabled={!on}
            aria-invalid={on && !daysValid ? true : undefined}
            onChange={(event) => setDays(event.target.value)}
          />
        </Field>
        <p className="foot-note">Saved answers are deleted after this many days</p>
        {on && !daysValid ? (
          <p className="form-error" role="alert">
            Enter a whole number of days from 1 to 365.
          </p>
        ) : null}
        <SettingsSaveRow pending={pending} dirty={dirty} error={error} onSave={onSave} onReset={reset} />
      </div>
    </Card>
  );
}
