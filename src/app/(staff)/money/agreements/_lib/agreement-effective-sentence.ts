import { sgToday } from "@/lib/deadlines/sg-today";
import { storedDayKey } from "@/lib/deadlines/stored-day-key";
import type { AgreementView } from "@/server/agreements/to-agreement-view";
import { agreementEffectiveText } from "./agreement-effective-text";

// The effective-date sentence of the Activation card, worded for the date: since a past or present day, from a future day, or
// from signing when the agreement has no date at all.
export function agreementEffectiveSentence(view: Pick<AgreementView, "effectiveDate" | "activatedAt">, now: Date = new Date()): string {
  if (!view.effectiveDate && !view.activatedAt) return "Effective from signing.";
  const future = view.effectiveDate !== null && view.effectiveDate > storedDayKey(sgToday(now));
  return (future ? "Takes effect on " : "Effective since ") + agreementEffectiveText(view) + ".";
}
