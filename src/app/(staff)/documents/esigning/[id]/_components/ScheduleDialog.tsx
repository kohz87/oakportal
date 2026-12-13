"use client";

import { useEffect, useRef, useState } from "react";
import { Button, DateInput, Dialog, Field, SelectInput, useToast } from "@/components/ui";
import { useKeptForm } from "@/app/(staff)/_shared/use-kept-form";
import { singaporeLocalMoment } from "@/lib/time/singapore-local-moment";
import { IDLE_ESIGNING_STATE } from "../_lib/esigning-idle-state";
import { expiryPreviewText } from "../_lib/expiry-preview-text";
import { scheduleDayOptions } from "../_lib/schedule-day-options";
import { REMIND_BEFORE_DAYS, REMIND_EVERY_DAYS } from "@/server/esigning/reminder-day-choices";
import { setEnvelopeScheduleAction } from "../actions/set-envelope-schedule-action";
import { EsigningMessage } from "./EsigningMessage";

type ExpiryChoice = "keep" | "7" | "14" | "30" | "date" | "never";

const EXPIRY_CHOICES: { value: ExpiryChoice; label: string }[] = [
  { value: "keep", label: "Keep as it is" },
  { value: "7", label: "+7 days" },
  { value: "14", label: "+14 days" },
  { value: "30", label: "+30 days" },
  { value: "date", label: "Pick a date" },
  { value: "never", label: "No expiry" },
];

export interface ScheduleDialogProps {
  envelopeId: string;
  /** The current expiry as an ISO time, or null for no expiry. */
  expiresAt: string | null;
  every: number | null;
  before: number | null;
  /** False for links shared by hand, or email not set up: then there are no reminder settings to change. */
  reminders: boolean;
  open: boolean;
  onClose: () => void;
}

// Changes the expiry and the reminder settings of a live envelope. Saving sends no email. Each setting posts "keep" when it is
// unchanged, so only what was changed is written.
export function ScheduleDialog({ envelopeId, expiresAt, every, before, reminders, open, onClose }: ScheduleDialogProps) {
  const { state, blocked, formProps } = useKeptForm(setEnvelopeScheduleAction, IDLE_ESIGNING_STATE);
  const { toast } = useToast();
  const [expiry, setExpiry] = useState<ExpiryChoice>("keep");
  const [everyValue, setEveryValue] = useState(every === null ? "off" : String(every));
  const [beforeValue, setBeforeValue] = useState(before === null ? "off" : String(before));
  const current = expiresAt ? new Date(expiresAt) : null;
  const today = singaporeLocalMoment(new Date()).slice(0, 10);
  const afterCurrent = current ? singaporeLocalMoment(new Date(current.getTime() + 24 * 60 * 60 * 1000)).slice(0, 10) : today;
  const minDate = afterCurrent > today ? afterCurrent : today;
  const noExpiryAfter = expiry === "never" || (expiry === "keep" && current === null);
  const preview = expiryPreviewText(expiry, current, new Date());
  const everyPosted = everyValue === (every === null ? "off" : String(every)) ? "keep" : everyValue;
  // With no expiry there is nothing to choose: "keep", and the service clears the stored value only if this save removes the expiry.
  const beforePosted = noExpiryAfter ? "keep" : beforeValue === (before === null ? "off" : String(before)) ? "keep" : beforeValue;

  // Each saved result closes the dialog once and says its message once, however often the parent re-renders.
  const handled = useRef<unknown>(null);
  useEffect(() => {
    if (!state.ok || !state.message || handled.current === state) return;
    handled.current = state;
    toast(state.message);
    onClose();
  }, [state, toast, onClose]);

  return (
    <Dialog open={open} onClose={onClose} label="Change the schedule">
      <h2>Change the schedule</h2>
      <form {...formProps} className="stack form-gap">
        <input type="hidden" name="envelopeId" value={envelopeId} />
        <input type="hidden" name="expiry" value={expiry} />
        {/* Not a Field: a label around buttons would press the first one when its words are clicked. */}
        <div className="field">
          <span>Expiry</span>
          <div className="esg-chips" role="group" aria-label="New expiry">
            {EXPIRY_CHOICES.map((choice) => (
              <button
                key={choice.value}
                type="button"
                className={expiry === choice.value ? "chip on" : "chip"}
                aria-pressed={expiry === choice.value}
                onClick={() => setExpiry(choice.value)}
              >
                {choice.label}
              </button>
            ))}
          </div>
        </div>
        {expiry === "date" ? (
          <Field label="New expiry date">
            <DateInput name="date" min={minDate} required />
          </Field>
        ) : null}
        {preview ? <p className="foot-note">{preview}</p> : null}
        {reminders ? (
          <>
            <input type="hidden" name="every" value={everyPosted} />
            <input type="hidden" name="before" value={beforePosted} />
            <Field label="Remind every">
              <SelectInput value={everyValue} onChange={(event) => setEveryValue(event.target.value)} options={scheduleDayOptions(REMIND_EVERY_DAYS, every)} />
            </Field>
            <Field label="Remind before expiry">
              <SelectInput
                value={noExpiryAfter ? "off" : beforeValue}
                disabled={noExpiryAfter}
                onChange={(event) => setBeforeValue(event.target.value)}
                options={scheduleDayOptions(REMIND_BEFORE_DAYS, before)}
              />
            </Field>
            {noExpiryAfter ? <p className="foot-note">Set an expiry first.</p> : null}
            <p className="foot-note">A reminder that is already due goes at the next daily run, 10:00.</p>
          </>
        ) : null}
        <p className="foot-note">Saving sends no email. Emails already sent show the old expiry date.</p>
        {!state.ok ? <EsigningMessage state={state} /> : null}
        <div className="acts">
          <Button type="button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={blocked}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
