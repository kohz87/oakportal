
import type { Ctx } from "@/lib/ctx/types";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { listPartedSigners } from "@/server/esigning/list-parted-signers";
import type { EnvelopeViewData } from "../_lib/envelope-view-data";
import { loadDocumentCompanies } from "./load-document-companies";

// Loads one envelope in the shape the wizard uses. The only file that follows getEnvelope's view.
export async function loadEnvelopeView(ctx: Ctx, envelopeId: string): Promise<EnvelopeViewData> {
  const view = await getEnvelope(ctx, { envelopeId });
  const companies = await loadDocumentCompanies(ctx, envelopeId);
  const reminders = view.reminderFrequencyDays !== null;
  return {
    id: view.id,
    title: view.title,
    status: view.status,
    companyId: view.companyId,
    companyName: view.companyName,
    signingOrder: view.signingOrder,
    documents: view.documents.map((document) => ({
      id: document.id,
      fileName: document.fileName,
      pageCount: document.pageCount,
      hash: document.originalHash,
      sourceKind: document.sourceKind,
      sourceId: document.sourceId,
      visibility: document.visibility,
      companyId: companies.get(document.id) ?? null,
      toRead: document.toRead === true,
    })),
    recipients: view.recipients.map((recipient) => ({
      id: recipient.id,
      name: recipient.name,
      email: recipient.email ?? "",
      role: recipient.role ?? "",
      address: recipient.address ?? "",
      contactId: recipient.contactId,
      officerId: recipient.officerId,
      type: recipient.type,
      signingGroup: recipient.signingGroup,
      signingOrder: recipient.signingOrder,
      requiresAccessCode: recipient.requiresAccessCode,
    })),
    fields: view.fields.map((field) => ({
      id: field.id,
      envelopeDocumentId: field.documentId,
      recipientId: field.recipientId,
      page: field.pageNumber,
      x: field.xPercent,
      y: field.yPercent,
      width: field.widthPercent,
      height: field.heightPercent,
      type: field.type,
      required: field.required,
      label: field.label,
    })),
    delivery: {
      deliveryMethod: view.deliveryMethod,
      emailSubject: view.emailSubject,
      emailMessage: view.message,
      expiryDays: view.expiryDays,
      expiresAt: view.expiresAt,
      remindBeforeDays: view.expiryWarningDays,
      remindersEnabled: reminders,
      reminderEveryDays: view.reminderFrequencyDays,
      reminderMaxCount: view.reminderMaxCount,
      notifySignersOnCompletion: view.notifySignersOnCompletion,
      copyCcOnCompletion: view.copyCcOnCompletion,
      saveToSharePoint: view.saveToSharePoint,
    },
    partedSigners: view.status === "DRAFT" && view.companyId ? await listPartedSigners(ctx, view.id, view.companyId) : [],
  };
}
