"use client";

import { Card, KeyValue } from "@/components/ui";
import type { WizardState } from "../_lib/wizard-types";

// The settings the envelope will be sent with, in one place for a last check.
export function ReviewSummaryCard({ state, sharePointOn }: { state: WizardState; sharePointOn: boolean }) {
  const d = state.delivery;
  const expires = d.expiryDays === 0 ? "Never" : d.expiryDays + " days after sending";
  const reminders = d.remindersOn ? "Every " + d.everyDays + (d.everyDays === 1 ? " day" : " days") + ", up to " + d.maxReminders : "Off";
  const cc = d.copyCcOnCompletion ? state.copyTo.map((copy) => copy.name).join(", ") || "No one" : "Off";
  return (
    <Card title="Summary">
      <KeyValue
        pairs={[
          ["Company", state.companyName ?? "None (ad hoc)"],
          ["Delivery", d.method === "link" ? "Links you share yourself" : "Email to signers"],
          ["Access", d.access === "code" ? "Signing link with a one-time code" : "Signing link only"],
          ["Expires", expires],
          ["Reminders", reminders],
          ["CC when done", cc],
          ["Save to", sharePointOn ? "Vault, and SharePoint" : "Vault only (SharePoint is switched off)"],
        ]}
      />
    </Card>
  );
}
