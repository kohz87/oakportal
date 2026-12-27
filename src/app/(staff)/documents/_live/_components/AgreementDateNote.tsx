"use client";

import { useState } from "react";
import type { DeskAsks } from "../_lib/desk-types";

export interface AgreementDateNoteProps {
  /** The day typed in the document, YYYY-MM-DD. */
  day: string;
  agreement: NonNullable<DeskAsks["agreementDate"]>;
}

// Beside an effective date that somebody typed while the agreement has none: it stands in this document alone, and one press puts it into the agreement too, for who may do that now. It asks first when that unlocks a finalised letter.
export function AgreementDateNote({ day, agreement: { given, give } }: AgreementDateNoteProps) {
  const [giving, setGiving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [asked, setAsked] = useState<{ day: string; letter: string } | null>(null);
  if (given !== null) {
    if (given.day !== day && given.unlocked === null) return null;
    return (
      <p className="foot-note" role="status">
        {(given.day === day ? "The agreement has this date too." : "") + (given.unlocked === null ? "" : " “" + given.unlocked + "” was unlocked: open it, save it and finalise it again.")}
      </p>
    );
  }
  const press = async (unlock: boolean) => {
    setGiving(true);
    setError(null);
    const answer = await give!(day, unlock);
    setAsked(answer && "asks" in answer ? { day, letter: answer.asks } : null);
    setError(answer && "error" in answer ? answer.error : null);
    setGiving(false);
  };
  // Another day is another question.
  const letter = asked?.day === day ? asked.letter : null;
  return (
    <>
      {give && letter !== null ? (
        <p className="foot-note live-links" role="status">
          This unlocks the finalised letter “{letter}”, which then has to be saved and finalised again.{" "}
          <button type="button" className="live-link" disabled={giving} onClick={() => void press(true)}>
            Unlock it and put the date in
          </button>{" "}
          <button type="button" className="live-link" disabled={giving} onClick={() => setAsked(null)}>
            Cancel
          </button>
        </p>
      ) : (
        <p className="foot-note live-links">
          Only in this document.{" "}
          {give ? (
            <button type="button" className="live-link" disabled={giving} onClick={() => void press(false)}>
              Put it into the agreement too
            </button>
          ) : null}
        </p>
      )}
      {error ? (
        <p className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
