"use client";

import { useId, useState } from "react";
import { Field, TextInput } from "@/components/ui";
import { CONTACT_PURPOSES } from "../_lib/contact-purposes";
import { FieldErrors } from "./FieldErrors";

export interface ContactContactFieldsProps {
  errors: Record<string, string[]>;
  /** The saved main email and phone when editing. */
  initialEmail?: string;
  initialPhone?: string;
  /** Edit only: the saved details these boxes were opened on. */
  emailDetailId?: string;
  phoneDetailId?: string;
  /** Edit only: the saved "Used for" ticks of the main email and phone (the boxes start ticked as saved). */
  initialPurposes?: readonly string[];
  /** Editing a saved contact: the saved details and ticks are sent back with the form so only a real change is saved. */
  editing?: boolean;
}

// Email and phone for a contact, then the purposes as check-box chips (mockup: label.chip with a checkbox) under a visible group label, the same on Add and Edit.
// Adding makes them contact details; editing changes the main email and phone, and blank removes it, and the ticks change what the main
// email and phone are used for, and stay off (with a note) while there is no email or phone for them to apply to. More details are added from the contact page.
export function ContactContactFields({ errors, initialEmail = "", initialPhone = "", emailDetailId, phoneDetailId, initialPurposes = [], editing = false }: ContactContactFieldsProps) {
  const [email, setEmail] = useState(initialEmail);
  const [phone, setPhone] = useState(initialPhone);
  const hintId = useId();
  const noDetail = email.trim() === "" && phone.trim() === "";
  // The note takes its place in the page from the first time it shows, so the button below never moves when it comes or goes. A
  // contact that has an email or phone on load has no note (and no gap) until one of them is cleared.
  const [noteSeen, setNoteSeen] = useState(noDetail);
  if (noDetail && !noteSeen) setNoteSeen(true);
  return (
    <>
      {editing ? (
        <>
          <input type="hidden" name="purposesSaved" value={initialPurposes.join("|")} />
          <input type="hidden" name="emailDetailId" value={emailDetailId ?? ""} />
          <input type="hidden" name="emailSaved" value={initialEmail} />
          <input type="hidden" name="phoneDetailId" value={phoneDetailId ?? ""} />
          <input type="hidden" name="phoneSaved" value={initialPhone} />
        </>
      ) : null}
      <div className="grid contact-fields">
        <Field label="Email">
          <TextInput name="email" type="email" maxLength={200} autoComplete="off" defaultValue={initialEmail} onInput={(event) => setEmail(event.currentTarget.value)} />
          <FieldErrors name="email" messages={errors.email} />
        </Field>
        <Field label="Phone">
          <TextInput name="phone" type="tel" maxLength={20} autoComplete="off" defaultValue={initialPhone} onInput={(event) => setPhone(event.currentTarget.value)} />
          <FieldErrors name="phone" messages={errors.phone} />
        </Field>
      </div>
      <fieldset className="fs contact-purposes">
        <legend>Main email and phone used for</legend>
        <div className="chips">
          {CONTACT_PURPOSES.map((purpose) => (
            <label key={purpose} className="chip contact-chip-check">
              <input type="checkbox" name="purposes" value={purpose} defaultChecked={initialPurposes.includes(purpose)} disabled={noDetail} aria-describedby={noDetail ? hintId : undefined} />
              {purpose}
            </label>
          ))}
        </div>
      </fieldset>
      {noteSeen ? (
        <p id={noDetail ? hintId : undefined} className={noDetail ? "foot-note" : "foot-note keep-space"} aria-hidden={noDetail ? undefined : true}>
          Add an email or phone first.
        </p>
      ) : null}
    </>
  );
}
