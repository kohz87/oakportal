
import { expiresAtFromDays } from "./expires-at";
import type { WizardDelivery } from "./wizard-types";

// The delivery settings as the service takes them. Expiry is worked out from now, at the moment of saving.
export function deliveryInput(delivery: WizardDelivery, now: Date) {
  return {
    deliveryMethod: delivery.method === "email" ? ("EMAIL" as const) : ("SHARE_LINK" as const),
    emailSubject: delivery.subject.trim() || null,
    emailMessage: delivery.message.trim() || null,
    expiresAt: expiresAtFromDays(delivery.expiryDays, now),
    remindersEnabled: delivery.remindersOn,
    reminderEveryDays: delivery.remindersOn ? delivery.everyDays : null,
    reminderMaxCount: delivery.remindersOn ? delivery.maxReminders : null,
    notifySignersOnCompletion: delivery.notifySignersOnCompletion,
    copyCcOnCompletion: delivery.copyCcOnCompletion,
    attachCertificate: delivery.attachCertificate,
    saveToSharePoint: delivery.saveToSharePoint,
  };
}
