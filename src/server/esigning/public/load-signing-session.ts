import type { Ctx } from "@/lib/ctx/types";
import { getScopedDb } from "@/lib/db/scoped";
import { NotFoundError } from "@/lib/errors";
import { isMyTurn, type SigningOrderMode, type TurnRecipient } from "./is-my-turn";
import { signingPageState, type SigningPageState } from "./signing-page-state";

export interface SigningFieldView {
  id: string;
  type: string;
  pageNumber: number;
  xPercent: number;
  yPercent: number;
  widthPercent: number;
  heightPercent: number;
  label: string | null;
  required: boolean;
  value: string | null;
  hasSignature: boolean;
}

export interface SigningDocumentView {
  id: string;
  fileName: string;
  pageCount: number;
  fields: SigningFieldView[];
}

export interface SigningSessionView {
  state: SigningPageState;
  envelope: { id: string; title: string; message: string | null; status: string; expiresAt: Date | null; companyName: string; certificateId: string };
  recipient: {
    id: string;
    name: string;
    email: string | null;
    status: string;
    requiresAccessCode: boolean;
    consentedAt: Date | null;
    signedAt: Date | null;
    sessionVersion: number;
  };
  documents: SigningDocumentView[];
}

// Everything the signing page shows for one recipient, read through that recipient's client-link ctx.
export async function loadSigningSession(
  ctx: Ctx,
  input: { recipientId: string; accessVerified: boolean; now: Date },
): Promise<SigningSessionView> {
  const scoped = getScopedDb(ctx);
  const recipient = await scoped.esigningEnvelopeRecipient.findFirst({ where: { id: input.recipientId } });
  if (!recipient || recipient.removedAt) throw new NotFoundError("This signing link is not active.");
  const envelope = await scoped.esigningEnvelope.findFirst({ where: { id: recipient.envelopeId } });
  if (!envelope || envelope.deletedAt) throw new NotFoundError("This signing link is not active.");
  const [company, everyone, allDocuments, assigned, fields, values] = await Promise.all([
    envelope.companyId
      ? scoped.company.findFirst({ where: { id: envelope.companyId }, select: { name: true } })
      : Promise.resolve(null),
    scoped.esigningEnvelopeRecipient.findMany({
      where: { envelopeId: envelope.id },
      select: { id: true, type: true, status: true, signingOrder: true, signingGroup: true, removedAt: true },
    }),
    scoped.esigningEnvelopeDocument.findMany({
      where: { envelopeId: envelope.id },
      orderBy: { sortOrder: "asc" },
      select: { id: true, fileName: true, pageCount: true },
    }),
    scoped.esigningRecipientDocument.findMany({ where: { recipientId: recipient.id }, select: { documentId: true } }),
    scoped.esigningDocumentFieldDefinition.findMany({
      where: { recipientId: recipient.id },
      orderBy: [{ documentId: "asc" }, { sortOrder: "asc" }],
    }),
    scoped.esigningDocumentFieldValue.findMany({ where: { recipientId: recipient.id } }),
  ]);
  // Until the signer has signed, the stored rows are drafts: they reach the signing page only through loadDraftAnswers, never
  // through this view (which the staff preview also shows).
  const finalValues = recipient.status === "SIGNED" ? values : [];
  // A signer sees only the documents assigned to them, never the names of the others.
  const assignedIds = new Set(assigned.map((row) => row.documentId));
  const documents = allDocuments.filter((doc) => assignedIds.has(doc.id));
  const valueByField = new Map(finalValues.map((v) => [v.fieldDefinitionId, v]));
  const turnList: TurnRecipient[] = everyone.map((r) => ({
    id: r.id,
    type: r.type,
    status: r.status,
    signingOrder: r.signingOrder,
    signingGroup: r.signingGroup,
    removedAt: r.removedAt,
  }));
  const me = turnList.find((r) => r.id === recipient.id);
  const myTurn = me ? isMyTurn(turnList, me, envelope.signingOrder as SigningOrderMode) : false;
  const state = signingPageState({
    envelopeStatus: envelope.status,
    expiresAt: envelope.expiresAt,
    now: input.now,
    recipientStatus: recipient.status,
    myTurn,
    consented: recipient.consentedAt !== null,
    requiresAccessCode: recipient.requiresAccessCode,
    accessVerified: input.accessVerified,
  });
  return {
    state,
    envelope: {
      id: envelope.id,
      title: envelope.title,
      message: envelope.message,
      status: envelope.status,
      expiresAt: envelope.expiresAt,
      companyName: company?.name ?? "",
      certificateId: envelope.certificateId,
    },
    recipient: {
      id: recipient.id,
      name: recipient.name,
      email: recipient.email,
      status: recipient.status,
      requiresAccessCode: recipient.requiresAccessCode,
      consentedAt: recipient.consentedAt,
      signedAt: recipient.signedAt,
      sessionVersion: recipient.sessionVersion,
    },
    documents: documents.map((doc) => ({
      id: doc.id,
      fileName: doc.fileName,
      pageCount: doc.pageCount,
      fields: fields
        .filter((f) => f.documentId === doc.id)
        .map((f) => {
          const v = valueByField.get(f.id);
          return {
            id: f.id,
            type: f.type,
            pageNumber: f.pageNumber,
            xPercent: f.xPercent,
            yPercent: f.yPercent,
            widthPercent: f.widthPercent,
            heightPercent: f.heightPercent,
            label: f.label,
            required: f.required,
            value: v?.value ?? null,
            hasSignature: v?.signatureFileId != null,
          };
        }),
    })),
  };
}
