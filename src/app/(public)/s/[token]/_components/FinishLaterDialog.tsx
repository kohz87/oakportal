"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Dialog } from "@/components/ui";
import type { SaveOutcome } from "../_lib/create-save-queue";

type Result = "pending" | SaveOutcome;

const HEADINGS: Record<Result, string> = {
  pending: "Finish later",
  saved: "Your progress is saved",
  failed: "Your progress is not saved",
  reload: "Your progress is not saved",
};
const TEXTS: Record<Result, string> = {
  pending: "Saving your progress…",
  saved: "Come back with the same link to carry on.",
  failed: "Check your connection and try again. Keep this page open so you do not lose your answers.",
  reload: "This page can no longer save. Reload it to see where things stand.",
};

// "Finish later": saves the progress, then says so. It never says saved before the save has answered yes. One status region
// stays on the dialog throughout, so a screen reader hears the answer as well as the wait.
export function FinishLaterDialog({
  save,
  expiresLabel,
  requiresCode,
  onReload,
  onClose,
}: {
  save(): Promise<SaveOutcome>;
  expiresLabel: string | null;
  requiresCode: boolean;
  onReload(): void;
  onClose(): void;
}) {
  const [result, setResult] = useState<Result>("pending");
  const [attempt, setAttempt] = useState(0);
  const saveRef = useRef(save);
  saveRef.current = save;
  const actions = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let live = true;
    setResult("pending");
    saveRef.current().then(
      (outcome) => {
        if (live) setResult(outcome);
      },
      () => {
        if (live) setResult("failed");
      },
    );
    return () => {
      live = false;
    };
  }, [attempt]);

  // The buttons arrive with the answer: the keyboard goes to the main one.
  useEffect(() => {
    actions.current?.querySelector<HTMLButtonElement>("button:last-of-type")?.focus();
  }, [result]);

  return (
    <Dialog open onClose={onClose} label="Finish later">
      <div role="status" aria-live="polite">
        <h2>{HEADINGS[result]}</h2>
        <p>{TEXTS[result]}</p>
        {result === "saved" && expiresLabel ? <p className="foot-note">You can sign until {expiresLabel}.</p> : null}
        {result === "saved" && requiresCode ? <p className="foot-note">You will be asked for a new code.</p> : null}
      </div>
      {result === "pending" ? null : (
        <div className="acts" ref={actions}>
          {result === "saved" ? null : <Button onClick={onClose}>Close</Button>}
          {result === "saved" ? (
            <Button variant="primary" onClick={onClose}>
              Keep signing
            </Button>
          ) : result === "reload" ? (
            <Button variant="primary" onClick={onReload}>
              Reload
            </Button>
          ) : (
            <Button variant="primary" onClick={() => setAttempt((n) => n + 1)}>
              Try again
            </Button>
          )}
        </div>
      )}
    </Dialog>
  );
}
