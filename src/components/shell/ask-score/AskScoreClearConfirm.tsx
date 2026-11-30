"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { clearAskScoreAction } from "@/app/(staff)/_score/actions/clear-ask-score-action";

export interface AskScoreClearConfirmProps {
  /** The questions are hidden; the window loads again. */
  onCleared: () => void;
  onCancel: () => void;
}

// The one-line confirm under the window header (not a browser confirm). Clear hides the person's questions from the window only.
export function AskScoreClearConfirm({ onCleared, onCancel }: AskScoreClearConfirmProps) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Focus lands on the safe choice, so Enter does not clear by accident.
  useEffect(() => {
    rootRef.current?.querySelector<HTMLElement>("[data-keep]")?.focus();
  }, []);

  function clear() {
    setError(null);
    startTransition(async () => {
      const result = await clearAskScoreAction();
      if (result.ok) onCleared();
      else setError(result.error ?? "Couldn't clear the questions. Try again.");
    });
  }

  return (
    <div className="sp-clear" role="group" aria-label="Clear questions" ref={rootRef}>
      <span>Clear these questions from the window? They stay in Earlier questions.</span>
      <div className="acts">
        <Button type="button" variant="primary" size="sm" disabled={pending} onClick={clear}>
          {pending ? "Clearing…" : "Clear"}
        </Button>
        <Button type="button" size="sm" disabled={pending} onClick={onCancel} data-keep="">
          Keep
        </Button>
      </div>
      {error ? (
        <span className="s" role="alert">
          {error}
        </span>
      ) : null}
    </div>
  );
}
