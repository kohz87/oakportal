"use client";

import { useState } from "react";
import { ConfirmDialog, MoreMenu } from "@/components/ui";
import { duplicateFormFieldAction } from "../actions/duplicate-form-field-action";
import { removeFormFieldAction } from "../actions/remove-form-field-action";

export interface FieldRowMenuProps {
  formId: string;
  fieldId: string;
  isFirst: boolean;
  isLast: boolean;
  /** A repeat-group start or end. Copying and removing it here are not offered. */
  isRepeatMarker: boolean;
  onAddBelow(): void;
  onMove(dir: "up" | "down"): void;
}

// The "..." menu for one question: copy, add below, move up or down, and remove (which asks first).
export function FieldRowMenu({ formId, fieldId, isFirst, isLast, isRepeatMarker, onAddBelow, onMove }: FieldRowMenuProps) {
  const [asking, setAsking] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const duplicate = async (close: () => void) => {
    close();
    setPending(true);
    setError(null);
    try {
      const result = await duplicateFormFieldAction({ formId, fieldId });
      if (result && !result.ok) setError(result.error);
    } catch {
      setError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  const remove = async () => {
    setPending(true);
    setRemoveError(null);
    const data = new FormData();
    data.set("formId", formId);
    data.set("fieldId", fieldId);
    try {
      const result = await removeFormFieldAction(null, data);
      if (result && !result.ok) setRemoveError(result.error);
      else setAsking(false);
    } catch {
      setRemoveError("Could not reach the server. Check your connection and try again.");
    } finally {
      setPending(false);
    }
  };

  return (
    <>
      <MoreMenu label="More actions for this question">
        {(close) => (
          <>
            {isRepeatMarker ? null : (
              <button type="button" disabled={pending} onClick={() => void duplicate(close)}>
                Duplicate
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                close();
                onAddBelow();
              }}
            >
              Add question below
            </button>
            <button
              type="button"
              disabled={isFirst || pending}
              onClick={() => {
                close();
                onMove("up");
              }}
            >
              Move up
            </button>
            <button
              type="button"
              disabled={isLast || pending}
              onClick={() => {
                close();
                onMove("down");
              }}
            >
              Move down
            </button>
            {isRepeatMarker ? null : (
              // TODO(lead): use fm-repeat's RepeatMarkerRemove for repeat markers
              <button
                type="button"
                disabled={pending}
                onClick={() => {
                  close();
                  setRemoveError(null);
                  setAsking(true);
                }}
              >
                Remove
              </button>
            )}
          </>
        )}
      </MoreMenu>
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
      <ConfirmDialog
        open={asking}
        title="Remove this question?"
        confirmLabel="Remove question"
        danger
        pending={pending}
        error={removeError}
        onConfirm={() => void remove()}
        onCancel={() => setAsking(false)}
      >
        <p>The question is taken off the form. Answers people already gave to it stay on their responses.</p>
      </ConfirmDialog>
    </>
  );
}
