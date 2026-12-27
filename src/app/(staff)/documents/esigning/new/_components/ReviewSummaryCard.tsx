"use client";

import { Card, KeyValue } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { expiresAtFromDays } from "@/server/esigning/expires-at-from-days";
import { reminderText } from "../../[id]/_lib/reminder-text";
import type { WizardState } from "../_lib/wizard-types";

// The settings the envelope will be sent with, in one place for a last check.
export function ReviewSummaryCard({ state, sharePointOn, mailOff = false }: { state: WizardState; sharePointOn: boolean; mailOff?: boolean }) {
  const d = state.delivery;
  const now = new Date();
  const cutoff = expiresAtFromDays(d.expiryDays, now);
  const fixed = d.expiryDays === -1 && d.fixedExpiresAt ? new Date(d.fixedExpiresAt) : null;
  const expires = cutoff
    ? d.expiryDays + " days after sending (" + formatDateTimeSgt(cutoff) + " if sent now)"
    : fixed
      ? formatDateTimeSgt(fixed) + (fixed.getTime() <= now.getTime() ? ". This date has passed: choose a new expiry before sending" : "")
      : "Never";
  const text = reminderText(d.remindersOn ? d.everyDays : null, d.maxReminders, d.remindBeforeDays, d.expiryDays !== 0);
  const reminders = text === "Off" ? "Off: none are sent automatically" : mailOff ? "None: email is not set up here" : d.method === "link" ? "None: a manual link gets no reminder emails" : text;
  const cc = d.copyCcOnCompletion ? state.copyTo.map((copy) => copy.name).join(", ") : "Off";
  return (
    <Card title="Summary">
      <KeyValue
        pairs={[
          ["Company", state.companyName ?? "None (ad hoc)"],
          ["Delivery", mailOff ? "Links you send yourself" : d.method === "link" ? "Manual link" : "Email to signers"],
          ["Access", d.access === "code" ? "Signing link with a one-time code" : "Signing link only"],
          ["Expires", <span key="expires" suppressHydrationWarning>{expires}</span>],
          ["Automatic reminders", reminders],
          ...(cc ? [["CC when done", mailOff && cc !== "Off" ? "None: email is not set up here" : cc] as [string, string]] : []),
          ["Save to", sharePointOn ? "Vault, and SharePoint" : "Vault only (SharePoint is switched off)"],
        ]}
      />
    </Card>
  );
}
