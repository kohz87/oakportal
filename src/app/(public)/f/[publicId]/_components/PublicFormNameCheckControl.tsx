"use client";

import { useEffect, useRef, useState } from "react";
import { TextInput } from "@/components/ui";
import { isNameCheckCurrent } from "@/lib/forms/name-check/is-name-check-current";
import { makeRequestGate } from "@/lib/forms/name-check/make-request-gate";
import { NAME_CHECK_NAME_MAX_LENGTH, NAME_CHECK_NAME_MIN_LENGTH, type NameCheckResultValue } from "@/lib/forms/name-check/name-check-types";
import { answerInputName } from "@/server/forms/public/answer-input-name";
import type { PublicFormField } from "@/server/forms/public/public-form-view";
import { normalizeCompanyName } from "@/server/forms/name-check/normalize-company-name";
import { nameCheckMemoryPrefix } from "./name-check-memory-prefix";
import type { PublicFieldAria } from "./public-field-aria";
import { PublicFormNameCheckMarks } from "./PublicFormNameCheckMarks";
import { PublicFormNameCheckResult } from "./PublicFormNameCheckResult";
import { requestNameCheck } from "./request-name-check";
import { restoreNameCheck } from "./restore-name-check";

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
// checked and is hidden as soon as the name changes; a slow answer for an older name is dropped. Unless the question is advisory,
// the person must have seen the name checked before going on; what the check found, or that it could not be made, never blocks.
// The result the server kept on the draft is drawn with the page, so it shows with no script too.
export function PublicFormNameCheckControl({ field, value, id, aria, checkUrl }: PublicFormNameCheckControlProps) {
  const [mounted, setMounted] = useState(false);
  const [typed, setTyped] = useState(value);
  const [result, setResult] = useState<NameCheckResultValue | null>(field.nameCheck?.result ?? null);
  const [seen, setSeen] = useState(field.nameCheck?.seen ?? "");
  const [proof, setProof] = useState("");
  const [checks, setChecks] = useState(0);
  const [checking, setChecking] = useState(false);
  const [gate] = useState(makeRequestGate);
  const mark = useRef<HTMLInputElement>(null);
  const remembered = nameCheckMemoryPrefix(checkUrl ?? "") + field.key;
  // The box is not controlled: it works before this script loads, and text typed (or restored by the browser) before then must
  // stay. On mount the box's own text is what counts.
  useEffect(() => {
    const input = document.getElementById(id);
    const text = input instanceof HTMLInputElement ? input.value : value;
    setTyped(text);
    setMounted(true);
    let stored: string | null = null;
    try {
      stored = checkUrl ? sessionStorage.getItem(remembered) : null;
    } catch {
      // Storage switched off: the person checks again.
    }
    const before = restoreNameCheck(stored, text, field.nameCheck?.result ?? null);
    if (before) {
      setSeen(before.name);
      setProof(before.proof);
      setResult(before.result);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);
  // A finished check is a change to the question, so the page takes its "check this name" mark off.
  useEffect(() => {
    if (checks > 0) mark.current?.dispatchEvent(new Event("change", { bubbles: true }));
  }, [checks]);

  const readOnly = field.isReadOnly;
  const shownResult = result && isNameCheckCurrent(result, typed) ? result : null;
  const canCheck = !readOnly && typed.trim().length >= NAME_CHECK_NAME_MIN_LENGTH;

  async function check() {
    if (!checkUrl || checking) return;
    const name = typed.trim();
    const token = gate.begin();
    setChecking(true);
    const answer = await requestNameCheck(checkUrl, field.key, name);
    // Only the newest request may change what is shown.
    if (!gate.isLatest(token)) return;
    const { proof: signed = "", ...found } = answer;
    const checked = normalizeCompanyName(name);
    setResult(found);
    setSeen(checked);
    setProof(signed);
    setChecks((count) => count + 1);
    setChecking(false);
    try {
      sessionStorage.setItem(remembered, JSON.stringify({ name: checked, proof: signed, result: found }));
    } catch {
      // Storage switched off: only a redrawn page asks for the check again.
    }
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
        {/* The button is not switched off while checking: that would drop the keyboard's place. */}
        {mounted && !readOnly && checkUrl && (
          <button type="button" className="btn" disabled={!canCheck && !checking} aria-disabled={checking || undefined} onClick={() => void check()}>
            {checking ? "Checking..." : "Check name"}
          </button>
        )}
      </div>
      {mounted && !readOnly && checkUrl && field.validation?.nameCheckMode !== "advisory" && <PublicFormNameCheckMarks ref={mark} fieldKey={field.key} seen={seen} proof={proof} />}
      <PublicFormNameCheckResult result={shownResult} />
    </div>
  );
}
