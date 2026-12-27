import type { EnvelopeViewData } from "./envelope-view-data";
import { firstOpenStep } from "./first-open-step";
import { initialWizardState } from "./initial-wizard-state";
import { orderChoice } from "./order-choice";
import { signerFromRecipient } from "./signer-from-recipient";
import { sourceLabel } from "./source-label";
import { stripExtension } from "./strip-extension";
import { toWizardFields } from "./to-wizard-fields";
import type { CopyVisibility, DeliveryChoice, WizardState } from "./wizard-types";

// The wizard's state for a saved envelope. Used on every load, so a refresh resumes where the draft was left.
export function toWizardState(view: EnvelopeViewData): WizardState {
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
  // A number of days resumes as it was saved. A date with no number is a fixed date from an older draft, kept exactly.
  const fixedExpiresAt = delivery.expiryDays === null && delivery.expiresAt ? delivery.expiresAt.toISOString() : null;
  const expiryDays = delivery.expiryDays ?? (fixedExpiresAt ? -1 : 0);
  const method: DeliveryChoice = delivery.deliveryMethod === "EMAIL" ? "email" : "link";
  const state: WizardState = {
    ...base,
    envelopeId: view.id,
    title: view.title,
    documents: view.documents.map((document) => ({
      envelopeDocumentId: document.id,
      name: stripExtension(document.fileName),
      pageCount: document.pageCount,
      hash: document.hash,
      sourceLabel: sourceLabel(document.sourceKind),
      sourceId: document.sourceId,
      visibility: document.visibility as CopyVisibility,
      companyId: document.companyId,
      ...(document.toRead ? { toRead: true } : {}),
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
      fixedExpiresAt,
      remindBeforeDays: delivery.remindBeforeDays,
      remindersOn: delivery.remindersEnabled,
      everyDays: delivery.reminderEveryDays ?? base.delivery.everyDays,
      maxReminders: delivery.reminderMaxCount ?? base.delivery.maxReminders,
      notifySignersOnCompletion: delivery.notifySignersOnCompletion,
      copyCcOnCompletion: delivery.copyCcOnCompletion,
      saveToSharePoint: delivery.saveToSharePoint,
    },
    activeSignerId: signers[0]?.id ?? null,
    ...(view.partedSigners?.length ? { partedSigners: { names: view.partedSigners, before: JSON.stringify(signers) } } : {}),
  };
  return { ...state, step: firstOpenStep(state) };
}
