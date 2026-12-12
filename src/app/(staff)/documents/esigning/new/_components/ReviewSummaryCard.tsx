"use client";

import { Card, KeyValue } from "@/components/ui";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { expiresAtFromDays } from "@/server/esigning/expires-at-from-days";
import type { WizardState } from "../_lib/wizard-types";

// The settings the envelope will be sent with, in one place for a last check.
export function ReviewSummaryCard({ state, sharePointOn }: { state: WizardState; sharePointOn: boolean }) {
  const d = state.delivery;
  const now = new Date();
  const cutoff = expiresAtFromDays(d.expiryDays, now);
  const fixed = d.expiryDays === -1 && d.fixedExpiresAt ? new Date(d.fixedExpiresAt) : null;
  const expires = cutoff
    ? d.expiryDays + " days after sending (" + formatDateTimeSgt(cutoff) + " if sent now)"
    : fixed
      ? formatDateTimeSgt(fixed) + (fixed.getTime() <= now.getTime() ? ". This date has passed: choose a new expiry before sending" : "")
      : "Never";
  const beforeExpiry = d.method === "email" && d.remindBeforeExpiry && d.expiryDays !== 0 ? ", and once 2 days before expiry" : "";
  const every = "Every " + d.everyDays + (d.everyDays === 1 ? " day" : " days") + ", up to " + d.maxReminders + beforeExpiry;
  const reminders = !d.remindersOn ? "Off: none are sent automatically" : d.method === "link" ? "None: links you share get no reminder emails" : every;
  const cc = d.copyCcOnCompletion ? state.copyTo.map((copy) => copy.name).join(", ") : "Off";
  return (
    <Card title="Summary">
      <KeyValue
        pairs={[
          ["Company", state.companyName ?? "None (ad hoc)"],
          ["Delivery", d.method === "link" ? "Links you share yourself" : "Email to signers"],
          ["Access", d.access === "code" ? "Signing link with a one-time code" : "Signing link only"],
          ["Expires", <span key="expires" suppressHydrationWarning>{expires}</span>],
          ["Automatic reminders", reminders],
          ...(cc ? [["CC when done", cc] as [string, string]] : []),
          ["Save to", sharePointOn ? "Vault, and SharePoint" : "Vault only (SharePoint is switched off)"],
        ]}
      />
    </Card>
  );
}
