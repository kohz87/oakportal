"use client";

import { useContext, useState, useTransition } from "react";
import { ConfirmDialog, DateInput, Field, TextArea } from "@/components/ui";
import { ToastContext } from "@/components/ui/ToastContext";
import { runConfirmedAction } from "@/app/(staff)/_shared/run-confirmed-action";
import { extendFormDraftAction } from "../actions/extend-form-draft-action";
import { shiftDayKey } from "@/lib/deadlines/shift-day-key";
import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

export interface ExtendDraftDialogProps {
  formId: string;
  draftId: string;
  /** The draft's current last day (YYYY-MM-DD, Singapore time). The new day must be after it. */
  currentExpiresOn: string;
  open: boolean;
  onClose: () => void;
}

const MAX_DAYS_AHEAD = 365;
const MAX_REASON = 500;

// The dialog that gives a saved draft a later last day. Asks for the new day and a reason; the day must be after the current one and at
// most 365 days from today (Singapore time). The server checks the same rules again. The caller owns when it is open.
export function ExtendDraftDialog({ formId, draftId, currentExpiresOn, open, onClose }: ExtendDraftDialogProps) {
  const [expiresOn, setExpiresOn] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const toast = useContext(ToastContext)?.toast;
  const min = shiftDayKey(currentExpiresOn, 1);
  const max = shiftDayKey(singaporeDayKey(new Date()), MAX_DAYS_AHEAD);
  const dayOk = isRealDayKey(expiresOn) && expiresOn >= min && expiresOn <= max;
  const reasonText = reason.trim();
  const reasonOk = reasonText.length > 0 && reasonText.length <= MAX_REASON;

  function close() {
    setError(null);
    onClose();
  }

  function confirm() {
    const formData = new FormData();
    formData.set("formId", formId);
    formData.set("draftId", draftId);
    formData.set("expiresOn", expiresOn);
    formData.set("reason", reasonText);
    setError(null);
    startTransition(async () => {
      const failure = await runConfirmedAction(extendFormDraftAction, formData, "Draft extended", toast);
      if (failure !== null) {
        setError(failure);
        return;
      }
      setExpiresOn("");
      setReason("");
      onClose();
    });
  }

  return (
    <ConfirmDialog
      open={open}
      title="Extend this draft?"
      confirmLabel="Extend"
      pending={pending}
      error={error}
      confirmDisabled={!dayOk || !reasonOk}
      onConfirm={confirm}
      onCancel={close}
    >
      <Field label="New last day">
        <DateInput value={expiresOn} min={min} max={max} onChange={(event) => setExpiresOn(event.target.value)} />
      </Field>
      <Field label="Why are you extending it?">
        <TextArea required maxLength={MAX_REASON} value={reason} onChange={(event) => setReason(event.target.value)} />
      </Field>
    </ConfirmDialog>
  );
}
