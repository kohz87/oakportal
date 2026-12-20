"use client";

import { useState } from "react";
import { Card, Field, TextArea, TextInput } from "@/components/ui";
import type { SettingsTabProps } from "../../_lib/build-settings-tab-props";
import { SettingsSaveRow } from "./SettingsSaveRow";
import { useSettingsSave } from "./use-settings-save";

export interface CompletionSettingsCardProps {
  formId: string;
  completion: SettingsTabProps["completion"];
}

// "Thank-you page": the title and message a person sees after sending, and the wording of the submit button. Only the boxes
// that changed are saved, and a cleared box is saved as nothing (null).
export function CompletionSettingsCard({ formId, completion }: CompletionSettingsCardProps) {
  const { save, pending, error } = useSettingsSave(formId, "completion");
  const [title, setTitle] = useState(completion.successTitle ?? "");
  const [message, setMessage] = useState(completion.successMessage ?? "");
  const [submit, setSubmit] = useState(completion.submitLabel ?? "");
  const values = { successTitle: title, successMessage: message, submitLabel: submit };
  const stored = { successTitle: completion.successTitle ?? "", successMessage: completion.successMessage ?? "", submitLabel: completion.submitLabel ?? "" };
  const changed = (Object.keys(values) as (keyof typeof values)[]).filter((key) => values[key].trim() !== stored[key].trim());
  const reset = () => {
    setTitle(stored.successTitle);
    setMessage(stored.successMessage);
    setSubmit(stored.submitLabel);
  };
  const onSave = () => {
    const patch = Object.fromEntries(changed.map((key) => [key, values[key].trim() === "" ? null : values[key].trim()]));
    save({ completion: patch });
  };
  return (
    <Card title="Thank-you page" subtitle="What a person sees after they send the form">
      <div className="stack">
        <Field label="Title">
          <TextInput value={title} maxLength={120} onChange={(event) => setTitle(event.target.value)} />
        </Field>
        <Field label="Message">
          <TextArea rows={4} value={message} maxLength={1000} onChange={(event) => setMessage(event.target.value)} />
        </Field>
        <p className="foot-note">{"You can use {reference} for the response reference"}</p>
        <Field label="Submit button wording">
          <TextInput value={submit} maxLength={60} onChange={(event) => setSubmit(event.target.value)} />
        </Field>
        <SettingsSaveRow pending={pending} dirty={changed.length > 0} error={error} onSave={onSave} onReset={reset} />
      </div>
    </Card>
  );
}
