"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button, DateInput, SelectInput, TextInput } from "@/components/ui";
import { COMPANY_STATUS_OPTIONS, ENTITY_TYPE_OPTIONS } from "../../../companies/_lib/company-options";
import { editFieldAction } from "../actions/edit-field-action";

export interface IntakeFieldEditProps {
  fieldId: string;
  fieldKey: string;
  label: string;
  /** What was read, as text. */
  value: string;
}

// Corrects one detail of a new company before it is created: a list for the entity type and status, a date box for dates (incorporation and registration, so no Today button), text otherwise.
export function IntakeFieldEdit({ fieldId, fieldKey, label, value }: IntakeFieldEditProps) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(value);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function save() {
    setError(null);
    startTransition(async () => {
      const result = await editFieldAction(fieldId, text);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setEditing(false);
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <Button size="sm" aria-label={"Edit " + label} onClick={() => setEditing(true)}>
        Edit
      </Button>
    );
  }
  const key = fieldKey.slice(fieldKey.indexOf(".") + 1);
  return (
    <span className="stack intake-edit">
      {key === "entityType" || key === "status" ? (
        <SelectInput aria-label={label} value={text} options={key === "status" ? COMPANY_STATUS_OPTIONS : ENTITY_TYPE_OPTIONS} onChange={(event) => setText(event.target.value)} />
      ) : key.endsWith("Date") ? (
        <DateInput aria-label={label} todayShortcut={false} value={text} onChange={(event) => setText(event.target.value)} />
      ) : (
        <TextInput aria-label={label} value={text} maxLength={200} onChange={(event) => setText(event.target.value)} />
      )}
      <span className="acts">
        <Button size="sm" variant="primary" disabled={pending} onClick={save}>
          Save
        </Button>
        <Button size="sm" disabled={pending} onClick={() => { setText(value); setError(null); setEditing(false); }}>
          Cancel
        </Button>
      </span>
      {error ? <span role="alert" className="foot-note">{error}</span> : null}
    </span>
  );
}
