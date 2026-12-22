"use client";

import { useState, type InputHTMLAttributes } from "react";
import { TextInput } from "@/components/ui";
import { idBoxNote } from "./id-box-note";

export interface PublicIdNumberInputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** The question asks for an NRIC or FIN (not a passport only): a number of that shape is checked when the person leaves the box. */
  checksLetter: boolean;
  /** The id of the message the page drew for this box after a refusal: it goes away as soon as the person types. */
  errorId: string;
}

// The box for an ID number. The browser is told not to fill it in (the page never sends an ID back, so a filled box is not the saved
// one). The refusal the page drew goes away when the person types, and a Singapore number with a wrong check letter is said so on leaving.
export function PublicIdNumberInput({ checksLetter, errorId, onBlur, onInput, ...rest }: PublicIdNumberInputProps) {
  const [note, setNote] = useState<string | null>(null);
  const noteId = errorId + "-note";
  const describedBy = [rest["aria-describedby"], note ? noteId : null].filter(Boolean).join(" ") || undefined;
  return (
    <>
      <TextInput
        {...rest}
        autoComplete="off"
        aria-describedby={describedBy}
        onInput={(event) => {
          setNote(null);
          const drawn = document.getElementById(errorId);
          if (drawn) drawn.hidden = true;
          event.currentTarget.removeAttribute("aria-invalid");
          onInput?.(event);
        }}
        onBlur={(event) => {
          const said = idBoxNote(event.currentTarget.value, checksLetter);
          setNote(said);
          // A box the browser filled in without any typing is judged here too: the page's old refusal must not outlive a filled box.
          if (event.currentTarget.value !== "") {
            const drawn = document.getElementById(errorId);
            if (drawn) drawn.hidden = true;
          }
          if (said) event.currentTarget.setAttribute("aria-invalid", "true");
          else if (event.currentTarget.value !== "") event.currentTarget.removeAttribute("aria-invalid");
          onBlur?.(event);
        }}
      />
      {note ? (
        <p id={noteId} role="alert" className="foot-note">
          {note}
        </p>
      ) : null}
    </>
  );
}
