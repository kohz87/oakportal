
import { expiresAtFromDays } from "./expires-at";
import type { WizardDelivery } from "./wizard-types";

// The delivery settings as the service takes them. Expiry is worked out from now, at the moment of saving.
export function deliveryInput(delivery: WizardDelivery, now: Date) {
  return {
    deliveryMethod: delivery.method === "email" ? ("EMAIL" as const) : ("SHARE_LINK" as const),
    // Blank text is sent as "": the service reads "" as clear this text, while null is not accepted.
    emailSubject: delivery.subject.trim(),
    emailMessage: delivery.message.trim(),
    expiresAt: expiresAtFromDays(delivery.expiryDays, now),
    remindersEnabled: delivery.remindersOn,
    reminderEveryDays: delivery.remindersOn ? delivery.everyDays : null,
    reminderMaxCount: delivery.remindersOn ? delivery.maxReminders : null,
    notifySignersOnCompletion: delivery.notifySignersOnCompletion,
    copyCcOnCompletion: delivery.copyCcOnCompletion,
    attachCertificate: delivery.attachCertificate,
    // SharePoint filing is not available until after launch, so a new envelope never asks for it.
    saveToSharePoint: false,
  };
}
