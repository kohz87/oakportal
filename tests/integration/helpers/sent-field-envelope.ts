import { db } from "@/lib/db/client";
import type { Ctx } from "@/lib/ctx/types";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { askForCode } from "./ask-for-code";
import { appliedBoxes } from "./applied-boxes";
import { makePdfBytes } from "./make-pdf-bytes";
import { strokePng } from "./stroke-png";
import { sessionVersionOf } from "./session-version-of";

export type FieldSpec = { signer: number; doc: number; type: "SIGNATURE" | "INITIALS" | "TEXT" | "NAME" | "CHECKBOX" | "DATE_SIGNED"; label?: string; required?: boolean };

export interface FieldEnvelopeInput {
  title?: string;
  order: "SEQUENTIAL" | "PARALLEL" | "MIXED";
  /** One PDF for each name, or a document of the vault or the generator; toRead: nobody signs it. */
  documents: { name: string; toRead?: boolean; source?: { kind: "GENERATED"; generatedDocumentId: string } | { kind: "VAULT"; vaultDocumentId: string } }[];
  signers: { name: string; code?: boolean; group?: "A" | "B" }[];
  fields: FieldSpec[];
  /** Left as a draft. */
  draft?: boolean;
}

const from = { ip: "203.0.113.9", userAgent: "vitest" };

// An envelope with made-up documents, signers and boxes, sent by link (or left as a draft), with the ways to act as each signer. Boxes are read back by
// their label. Everything goes through the real services.
export async function sentFieldEnvelope(staff: { ctx: Ctx; workspaceId: string; company: { id: string } }, input: FieldEnvelopeInput) {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: input.title ?? "ZZ UX TEST Envelope", companyId: staff.company.id });
  const documentIds: string[] = [];
  for (const { name, toRead, source } of input.documents) {
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: source ?? { kind: "UPLOAD", file: { name, bytes: await makePdfBytes(["ZZ UX TEST " + name]) } }, toRead });
    documentIds.push(added.envelopeDocumentId);
  }
  const { recipients } = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: input.order,
    recipients: input.signers.map(({ name, group }, at) => ({
      name,
      email: "zz.signer" + at + "@kopi.example",
      type: "SIGNER" as const,
      order: input.order === "SEQUENTIAL" ? at + 1 : null,
      group: input.order === "MIXED" ? (group ?? "A") : null,
      documentIds: [],
    })),
  });
  const signerIds = input.signers.map(({ name }) => recipients.find((one) => one.name === name)!.id);
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: input.fields.map(({ signer, doc, type, label, required = true }, at) => ({
      envelopeDocumentId: documentIds[doc]!,
      recipientId: signerIds[signer]!,
      type,
      label: label ?? null,
      required,
      page: 1,
      x: 0.1,
      y: 0.05 + at * 0.08,
      width: 0.4,
      height: 0.06,
    })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
    notifySignersOnCompletion: false, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  });
  if (!input.draft) await sendEnvelope(staff.ctx, { envelopeId });
  for (const [at, { code }] of input.signers.entries()) if (code) await askForCode(signerIds[at]!);
  const definitions = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId } });
  const ctxOf = (signer: number) => publicSigningCtx(staff.workspaceId, "Signer", signerIds[signer]!);
  const consent = async (signer: number) => recordConsent(ctxOf(signer), { recipientId: signerIds[signer]!, sessionVersion: await sessionVersionOf(signerIds[signer]!), envelopeId, accessVerified: true, ...from, now: new Date() });
  return {
    envelopeId,
    documentIds,
    signerIds,
    ctxOf,
    consent,
    fieldId: (label: string) => definitions.find((one) => one.label === label)!.id,
    /** Fills the boxes named by their label and signs. */
    async sign(signer: number, answers: Record<string, string> = {}) {
      const inputs: Record<string, string> = { ...(await appliedBoxes(signerIds[signer]!)) };
      for (const [label, value] of Object.entries(answers)) inputs[definitions.find((one) => one.label === label)!.id] = value;
      const picture = strokePng();
      return submitSignature(ctxOf(signer), {
        envelopeId, recipientId: signerIds[signer]!, signatureDataUrl: picture, initialsDataUrl: picture, inputs, accessVerified: true, ...from, now: new Date(),
      });
    },
  };
}
