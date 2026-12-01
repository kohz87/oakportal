"use client";

import { useState, useTransition, type ChangeEvent } from "react";
import { tickChecklistAction } from "../../actions/tick-checklist-action";

export interface ChecklistTickProps {
  id: string;
  label: string;
  done: boolean;
  /** The task is paused: the box is switched off until it is resumed. */
  disabled?: boolean;
}

// One checklist item with a box. Ticking saves straight away and rolls back if the save fails.
export function ChecklistTick({ id, label, done, disabled = false }: ChecklistTickProps) {
  const [checked, setChecked] = useState(done);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked;
    const formData = new FormData();
    formData.set("checklistItemId", id);
    formData.set("isCompleted", next ? "true" : "false");
    setChecked(next);
    start(async () => {
      const result = await tickChecklistAction(null, formData);
      if (result.ok) {
        setError(null);
      } else {
        setChecked(!next);
        setError(result.error);
      }
    });
  }

  return (
    <>
      <label className="li">
        <input type="checkbox" checked={checked} disabled={pending || disabled} title={disabled ? "Resume the task to tick items" : undefined} onChange={onChange} />
        <span className="a">{label}</span>
      </label>
      {error ? <p role="alert" className="form-error full">{error}</p> : null}
    </>
  );
}
