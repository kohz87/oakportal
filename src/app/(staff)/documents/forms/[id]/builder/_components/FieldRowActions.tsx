"use client";

import { useActionState } from "react";
import { moveFormFieldAction } from "../actions/move-form-field-action";
import { removeFormFieldAction } from "../actions/remove-form-field-action";
import type { FormActionState } from "../../../_lib/form-action-state";

export interface FieldRowActionsProps {
  formId: string;
  fieldId: string;
  isFirst: boolean;
  isLast: boolean;
}

// Move up, move down and remove for one question. Each is a small form posting to a server action.
export function FieldRowActions({ formId, fieldId, isFirst, isLast }: FieldRowActionsProps) {
  const [moveState, moveAction, moving] = useActionState<FormActionState, FormData>(moveFormFieldAction, null);
  const [removeState, removeAction, removing] = useActionState<FormActionState, FormData>(removeFormFieldAction, null);
  const error = (moveState && !moveState.ok ? moveState.error : null) ?? (removeState && !removeState.ok ? removeState.error : null);
  return (
    <span className="acts">
      <form action={moveAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="fieldId" value={fieldId} />
        <input type="hidden" name="direction" value="up" />
        <button type="submit" className="btn sm" disabled={isFirst || moving} aria-label="Move question up" title="Move question up">Up</button>
      </form>
      <form action={moveAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="fieldId" value={fieldId} />
        <input type="hidden" name="direction" value="down" />
        <button type="submit" className="btn sm" disabled={isLast || moving} aria-label="Move question down" title="Move question down">Down</button>
      </form>
      <form action={removeAction}>
        <input type="hidden" name="formId" value={formId} />
        <input type="hidden" name="fieldId" value={fieldId} />
        <button type="submit" className="btn sm d" disabled={removing} aria-label="Remove question" title="Remove question">Remove</button>
      </form>
      {error ? <span role="alert" className="notice">{error}</span> : null}
    </span>
  );
}
