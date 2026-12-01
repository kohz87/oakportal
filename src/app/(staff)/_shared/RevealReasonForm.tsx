"use client";

import { useEffect, useId, useState } from "react";
import { Button, Chip, TextInput } from "@/components/ui";
import { REVEAL_REASON_MAX, revealReasonSchema } from "@/lib/validation/reveal-reason-schema";

export const REVEAL_REASON_CHOICES = ["Filing with ACRA", "Checking identity (KYC)", "Correcting a record"] as const;

// The small step before an ID number is shown: a required reason (kept in the audit trail) with three quick picks.
// Focus moves into the box when it opens; Escape or Cancel closes it; the error shows under the box, never in a pop-up.
export function RevealReasonForm({
  onSubmit,
  onCancel,
  pending,
  error,
}: {
  onSubmit: (reason: string) => void;
  onCancel: () => void;
  pending: boolean;
  error: string | null;
}) {
  const [reason, setReason] = useState("");
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const errorId = useId();
  const check = revealReasonSchema.safeParse(reason);
  const message = error ?? (touched && !check.success ? check.error.issues[0]?.message : null);

  useEffect(() => {
    document.getElementById(inputId)?.focus();
  }, [inputId]);

  return (
    <form
      className="stack"
      onSubmit={(event) => {
        event.preventDefault();
        if (check.success && !pending) onSubmit(check.data);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onCancel();
        }
      }}
    >
      <label htmlFor={inputId}>Why do you need the full ID number?</label>
      <TextInput
        id={inputId}
        value={reason}
        maxLength={REVEAL_REASON_MAX + 50}
        autoComplete="off"
        aria-invalid={message ? true : undefined}
        aria-describedby={message ? errorId : undefined}
        onChange={(event) => setReason(event.target.value)}
        onBlur={() => setTouched(true)}
      />
      <div className="chips">
        {REVEAL_REASON_CHOICES.map((choice) => (
          <Chip
            key={choice}
            selected={reason === choice}
            onClick={() => {
              setReason(choice);
              setTouched(true);
            }}
          >
            {choice}
          </Chip>
        ))}
      </div>
      {message ? (
        <p id={errorId} className="form-error" role="alert">
          {message}
        </p>
      ) : null}
      <div className="acts">
        <Button type="submit" variant="primary" size="sm" icon="eye" disabled={!check.success || pending}>
          Reveal
        </Button>
        <Button size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
