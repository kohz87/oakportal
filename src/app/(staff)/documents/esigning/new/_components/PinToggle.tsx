"use client";

import { Button } from "@/components/ui";

export interface PinToggleProps {
  name: string;
  pinned: boolean;
  /** Why the person cannot be pinned (no contact yet, or no email); shown beside the button. */
  disabledReason: string | null;
  busy: boolean;
  /** Why the last pin or unpin of this person was refused. */
  error?: string | null;
  onToggle: () => void;
}

// The Pin or Unpin button beside a person in the signer picker. Its name says what a press will do, as the words on it do.
export function PinToggle({ name, pinned, disabledReason, busy, error, onToggle }: PinToggleProps) {
  return (
    <>
      <Button
        size="sm"
        variant="ghost"
        aria-label={(pinned ? "Unpin " : "Pin ") + name}
        reason={disabledReason ?? undefined}
        // Not disabled while saving: that would drop keyboard focus. A second press is ignored by the caller.
        aria-disabled={busy || undefined}
        onClick={onToggle}
      >
        {pinned ? "Unpin" : "Pin"}
      </Button>
      {error ? (
        <span className="form-error esg-pin-error" role="alert">
          {error}
        </span>
      ) : null}
    </>
  );
}
