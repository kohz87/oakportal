"use client";

import { useState } from "react";
import { Card, Field, FieldWarning, SegmentedControl, TextArea, TogglePill } from "@/components/ui";
import { looksLikeEmail } from "@/lib/validation/looks-like-email";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface NotificationSettingsCardProps {
  formId: string;
  staffEmailOn: boolean;
  recipients: SettingsTabProps["recipients"];
  attachmentMode: SettingsTabProps["attachmentMode"];
}

// "Staff emails". The switch saves at once and needs at least one saved address. Imported forms have addresses but no switch,
// so the switch shows off and says so. Addresses are saved with the attachment choice.
export function NotificationSettingsCard({ formId, staffEmailOn, recipients, attachmentMode }: NotificationSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "notifications");
  const [on, setOn] = useState(staffEmailOn);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [text, setText] = useState(recipients.join("\n"));
  const [mode, setMode] = useState(attachmentMode);
  // One address per line: trimmed, lower-cased, blanks and repeats dropped, the first one keeps its place.
  const lines = text.split(/\r?\n/).map((line) => line.trim().toLowerCase()).filter((line) => line !== "");
  const addresses = [...new Set(lines)];
  const invalid = addresses.filter((address) => !looksLikeEmail(address));
  const addressesChanged = addresses.join("\n") !== recipients.join("\n");
  const modeChanged = mode !== attachmentMode;
  const onSwitch = (next: boolean) => {
    if (next && recipients.length === 0) {
      setSwitchError("Add at least one email address first.");
      return;
    }
    setSwitchError(null);
    setOn(next);
    save({ notifications: { staffEmailEnabled: next } }, () => setOn(!next));
  };
  const onSave = () => {
    if (invalid.length > 0 || (!addressesChanged && !modeChanged)) return;
    if (on && addresses.length === 0) {
      setSwitchError("Keep at least one email address while staff emails are on, or switch them off first.");
      return;
    }
    setSwitchError(null);
    const patch: Record<string, unknown> = {};
    if (addressesChanged) patch.completionRecipientEmails = addresses;
    if (modeChanged) patch.attachmentMode = mode;
    save({ notifications: patch });
  };
  const reset = () => {
    setText(recipients.join("\n"));
    setMode(attachmentMode);
  };
  return (
    <Card title="Staff emails" subtitle="Who is emailed when a response arrives">
      <div className="stack">
        <TogglePill label="Email staff when a response arrives" checked={on} onChange={onSwitch} description="Sent to the addresses below" />
        {!on && recipients.length > 0 ? <p className="foot-note">Emails are off until you switch them on.</p> : null}
        {switchError ? (
          <p className="form-error" role="alert">
            {switchError}
          </p>
        ) : null}
        <Field label="Email addresses">
          <TextArea rows={3} value={text} onChange={(event) => setText(event.target.value)} />
        </Field>
        <FieldWarning>{invalid.length === 0 ? null : invalid.length === 1 ? "Check this address: " + invalid[0] : "Check these addresses: " + invalid.join(", ")}</FieldWarning>
        <SegmentedControl
          label="Attachments"
          items={[
            { value: "attachments", label: "PDF and files attached" },
            { value: "link_only", label: "Link only" },
          ]}
          value={mode}
          onChange={(value) => setMode(value === "link_only" ? "link_only" : "attachments")}
        />
        <SettingsSaveRow pending={pending} dirty={addressesChanged || modeChanged} error={error} onSave={onSave} onReset={reset} />
      </div>
    </Card>
  );
}
