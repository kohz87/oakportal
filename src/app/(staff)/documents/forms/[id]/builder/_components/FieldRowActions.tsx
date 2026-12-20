"use client";

import { startTransition, useActionState, useState } from "react";
import { ConfirmDialog } from "@/components/ui";
import { moveFormFieldAction } from "../actions/move-form-field-action";
import { removeFormFieldAction } from "../actions/remove-form-field-action";
import { RepeatMarkerRemove } from "./RepeatMarkerRemove";
import type { FormActionState } from "../../../_lib/form-action-state";

export interface FieldRowActionsProps {
  formId: string;
  fieldId: string;
  isFirst: boolean;
  isLast: boolean;
  /** A repeating section marker: Remove takes both markers away (after asking), not one question. */
  marker?: boolean;
}

// Move up, move down and remove for one question. Moving is a small form posting to a server action; removing asks first.
export function FieldRowActions({ formId, fieldId, isFirst, isLast, marker = false }: FieldRowActionsProps) {
  const [moveState, moveAction, moving] = useActionState<FormActionState, FormData>(moveFormFieldAction, null);
  const [removeState, removeAction, removing] = useActionState<FormActionState, FormData>(removeFormFieldAction, null);
  const [asking, setAsking] = useState(false);
  const error = moveState && !moveState.ok ? moveState.error : null;
  const remove = () => {
    const data = new FormData();
    data.set("formId", formId);
    data.set("fieldId", fieldId);
    startTransition(() => removeAction(data));
  };
  return (
    <span className="acts">
      <form action={moveAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="fieldId" value={fieldId} />
        <input type="hidden" name="direction" value="up" />
        <button type="submit" className="btn sm" disabled={isFirst || moving} aria-label="Move question up" title="Move question up">Move up</button>
      </form>
      <form action={moveAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="fieldId" value={fieldId} />
        <input type="hidden" name="direction" value="down" />
        <button type="submit" className="btn sm" disabled={isLast || moving} aria-label="Move question down" title="Move question down">Move down</button>
      </form>
      {marker ? (
        <RepeatMarkerRemove formId={formId} fieldId={fieldId} />
      ) : (
        <>
          <button type="button" className="btn sm d" onClick={() => setAsking(true)} aria-label="Remove question" title="Remove question">Remove</button>
          <ConfirmDialog open={asking} title="Remove this question?" confirmLabel="Remove question" danger pending={removing} error={removeState && !removeState.ok ? removeState.error : null} onConfirm={remove} onCancel={() => setAsking(false)}>
            <p>The question is taken off the form. Answers people already gave to it stay on their responses.</p>
          </ConfirmDialog>
        </>
      )}
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </span>
  );
}
