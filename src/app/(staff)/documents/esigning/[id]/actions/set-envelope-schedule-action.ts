"use server";

import { requireCtx } from "@/lib/auth/require-ctx";
import { setEnvelopeSchedule } from "@/server/esigning/set-envelope-schedule";
import { revalidateEnvelope } from "../_lib/revalidate-envelope";
import { toEsigningActionState, type EsigningActionState } from "../_lib/esigning-action-state";

// Changes the expiry and reminder settings of a live envelope from the schedule dialog. "keep" leaves a setting alone, "off" turns
// a reminder off; the service checks everything and writes the audit entry. No mail is sent.
export async function setEnvelopeScheduleAction(_previous: EsigningActionState, formData: FormData): Promise<EsigningActionState> {
  const envelopeId = String(formData.get("envelopeId") ?? "");
  const expiryChoice = String(formData.get("expiry") ?? "keep");
  const every = String(formData.get("every") ?? "keep");
  const before = String(formData.get("before") ?? "keep");
  const expiry =
    expiryChoice === "keep" || expiryChoice === ""
      ? undefined
      : expiryChoice === "never"
        ? { kind: "never" as const }
        : expiryChoice === "date"
          ? { kind: "date" as const, date: String(formData.get("date") ?? "").trim() }
          : { kind: "days" as const, days: Number(expiryChoice) };
  try {
    const ctx = await requireCtx();
    const result = await setEnvelopeSchedule(ctx, {
      envelopeId,
      expiry,
      reminderEveryDays: every === "keep" ? undefined : every === "off" ? null : Number(every),
      remindBeforeDays: before === "keep" ? undefined : before === "off" ? null : Number(before),
    });
    revalidateEnvelope(envelopeId);
    return { ok: true, message: result.changed ? "Schedule updated. No email was sent." : "Nothing changed." };
  } catch (err) {
    return toEsigningActionState(err);
  }
}
