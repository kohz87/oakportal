import type { EnvelopeViewData } from "./envelope-view-data";
import { firstOpenStep } from "./first-open-step";
import { initialWizardState } from "./initial-wizard-state";
import { nearestExpiry } from "./nearest-expiry";
import { orderChoice } from "./order-choice";
import { signerFromRecipient } from "./signer-from-recipient";
import { sourceLabel } from "./source-label";
import { stripExtension } from "./strip-extension";
import { toWizardFields } from "./to-wizard-fields";
import type { CopyVisibility, DeliveryChoice, WizardState } from "./wizard-types";
import { DAY_MS } from "@/lib/time/ms-constants";


// The wizard's state for a saved envelope. Used on every load, so a refresh resumes where the draft was left.
export function toWizardState(view: EnvelopeViewData, now: Date): WizardState {
  const base = initialWizardState(view.companyId, view.companyName);
  const signers = view.recipients
    .filter((recipient) => recipient.type === "SIGNER")
    .sort((a, b) => (a.signingOrder ?? 0) - (b.signingOrder ?? 0))
    .map(signerFromRecipient);
  const copyTo = view.recipients
    .filter((recipient) => recipient.type === "CC")
    .map((recipient) => ({ id: recipient.id, name: recipient.name, email: recipient.email }));
  const access = signers.length === 0 ? base.delivery.access : view.recipients.some((recipient) => recipient.requiresAccessCode) ? "code" : "link";
  const delivery = view.delivery;
  const expiryDays = nearestExpiry(delivery.expiresAt ? Math.round((delivery.expiresAt.getTime() - now.getTime()) / DAY_MS) : 0);
  const method: DeliveryChoice = delivery.deliveryMethod === "EMAIL" ? "email" : "link";
  return {
    ...base,
    envelopeId: view.id,
    title: view.title,
    step: firstOpenStep(view),
    documents: view.documents.map((document) => ({
      envelopeDocumentId: document.id,
      name: stripExtension(document.fileName),
      pageCount: document.pageCount,
      sourceLabel: sourceLabel(document.sourceKind),
      sourceId: document.sourceId,
      visibility: document.visibility as CopyVisibility,
    })),
    signers,
    copyTo,
    order: orderChoice(view.signingOrder),
    fields: toWizardFields(view.fields),
    delivery: {
      ...base.delivery,
      method,
      subject: delivery.emailSubject ?? "",
      message: delivery.emailMessage ?? "",
      access,
      expiryDays,
      remindersOn: delivery.remindersEnabled,
      everyDays: delivery.reminderEveryDays ?? base.delivery.everyDays,
      maxReminders: delivery.reminderMaxCount ?? base.delivery.maxReminders,
      notifySignersOnCompletion: delivery.notifySignersOnCompletion,
      copyCcOnCompletion: delivery.copyCcOnCompletion,
      attachCertificate: delivery.attachCertificate,
      saveToSharePoint: delivery.saveToSharePoint,
    },
    activeSignerId: signers[0]?.id ?? null,
  };
}
