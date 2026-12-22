"use client";

import { useEffect, useState } from "react";
import { TextInput } from "@/components/ui";
import { isNameCheckCurrent } from "@/lib/forms/name-check/is-name-check-current";
import { makeRequestGate } from "@/lib/forms/name-check/make-request-gate";
import { NAME_CHECK_NAME_MAX_LENGTH, NAME_CHECK_NAME_MIN_LENGTH, type NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicFormNameCheckResult } from "./PublicFormNameCheckResult";
import { requestNameCheck } from "./request-name-check";

export interface PublicFormNameCheckControlProps {
  field: PublicFormField;
  value: string;
  id: string;
  aria: PublicFieldAria;
  /** The check route for this form (the form's address with /name-check). Left out where no check may be made (the staff preview): then there is no button. */
  checkUrl?: string;
}

// A company name box with a "Check name" button. The box works with no script, exactly as a plain text box, so the answer is always
// posted. The button appears only after the page has loaded (with no script it never does). A result is shown for the name it
// checked and is hidden as soon as the name changes; a slow answer for an older name is dropped. The check never blocks the form.
export function PublicFormNameCheckControl({ field, value, id, aria, checkUrl }: PublicFormNameCheckControlProps) {
  const [mounted, setMounted] = useState(false);
  const [typed, setTyped] = useState(value);
  const [result, setResult] = useState<NameCheckResultValue | null>(null);
  const [checking, setChecking] = useState(false);
  const [gate] = useState(makeRequestGate);
  // The box is not controlled: it works before this script loads, and text typed (or restored by the browser) before then must
  // stay. On mount the box's own text is what counts.
  useEffect(() => {
    const input = document.getElementById(id);
    setTyped(input instanceof HTMLInputElement ? input.value : value);
    setMounted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  const readOnly = field.isReadOnly;
  const shownResult = result && isNameCheckCurrent(result, typed) ? result : null;
  const canCheck = !readOnly && !checking && typed.trim().length >= NAME_CHECK_NAME_MIN_LENGTH;

  async function check() {
    if (!checkUrl) return;
    const name = typed.trim();
    const token = gate.begin();
    setChecking(true);
    const answer = await requestNameCheck(checkUrl, field.key, name);
    // Only the newest request may change what is shown.
    if (!gate.isLatest(token)) return;
    setResult(answer);
    setChecking(false);
  }

  return (
    <div className="pub-name-check">
      <div className="pub-name-check-row">
        <TextInput
          id={id}
          name={answerInputName(field.key)}
          defaultValue={value}
          onChange={(event) => setTyped(event.target.value)}
          placeholder={field.placeholder ?? undefined}
          required={field.isRequired}
          readOnly={readOnly}
          maxLength={NAME_CHECK_NAME_MAX_LENGTH}
          autoComplete="off"
          {...aria}
        />
        {mounted && !readOnly && checkUrl && (
          <button type="button" className="btn" disabled={!canCheck} onClick={() => void check()}>
            {checking ? "Checking..." : "Check name"}
          </button>
        )}
      </div>
      <PublicFormNameCheckResult result={shownResult} />
    </div>
  );
}
