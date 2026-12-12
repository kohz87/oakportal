
import type { WizardDelivery } from "./wizard-types";

// The delivery settings as the service takes them. Expiry is saved as the number of days, never as a date worked out now; only
// the fixed date of an older draft is saved as a date.
export function deliveryInput(delivery: WizardDelivery) {
  const fixed = delivery.expiryDays === -1 ? delivery.fixedExpiresAt : null;
  return {
    deliveryMethod: delivery.method === "email" ? ("EMAIL" as const) : ("SHARE_LINK" as const),
    // Blank text is sent as "": the service reads "" as clear this text, while null is not accepted.
    emailSubject: delivery.subject.trim(),
    emailMessage: delivery.message.trim(),
    expiryDays: delivery.expiryDays > 0 ? delivery.expiryDays : null,
    expiresAt: fixed ? new Date(fixed) : null,
    // Nothing to remind before when the links never expire.
    remindBeforeDays: delivery.expiryDays === 0 ? null : delivery.remindBeforeDays,
    remindersEnabled: delivery.remindersOn,
    reminderEveryDays: delivery.remindersOn ? delivery.everyDays : null,
    reminderMaxCount: delivery.remindersOn ? delivery.maxReminders : null,
    notifySignersOnCompletion: delivery.notifySignersOnCompletion,
    copyCcOnCompletion: delivery.copyCcOnCompletion,
  };
}
