import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { saveSignatureSpecimen } from "@/server/profile/save-signature-specimen";
import { askForCode } from "./ask-for-code";
import { makeVaultUser } from "./make-vault-user";
import { strokePng } from "./stroke-png";

// Fixture for the sign-now tests: a staff member who is also a signer on a sent envelope. Made-up ZZ UX TEST people and
// @example.test addresses only.

const GRANTS: [string, PermissionAction][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];
export const OTHER_EMAIL = "zz.ux.wei@example.test";

export interface SelfSignOptions {
  /** A second, outside signer. "first" signs before the staff member, "after" signs after. */
  other?: "first" | "after";
  parallel?: boolean;
  /** Extra boxes for the staff member. */
  extra?: ("TEXT" | "OPTIONAL_TEXT" | "CHECKBOX" | "INITIALS")[];
  requiresAccessCode?: boolean;
  saved?: "none" | "signature" | "both";
  workspaces: string[];
}

export async function selfSignEnvelope(options: SelfSignOptions) {
  const staff = await makeVaultUser("sign-now", GRANTS);
  options.workspaces.push(staff.workspaceId);
  const email = (await db.user.findUniqueOrThrow({ where: { id: staff.userId } })).email;
  const saved = options.saved ?? "signature";
  if (saved !== "none") await saveSignatureSpecimen(staff.ctx, { kind: "signature", dataUrl: strokePng() });
  if (saved === "both") await saveSignatureSpecimen(staff.ctx, { kind: "initials", dataUrl: strokePng(90) });
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "ZZ UX TEST Share transfer", companyId: staff.company.id });
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "ZZ UX TEST Share transfer.pdf", bytes: await doc.save() } },
    visibility: "EVERYONE",
  });
  const mine = { name: "ZZ UX TEST Mei Ling", email, requiresAccessCode: false };
  const theirs = { name: "ZZ UX TEST Wei Ming", email: OTHER_EMAIL, requiresAccessCode: false };
  const people = options.other === "first" ? [theirs, mine] : options.other === "after" ? [mine, theirs] : [mine];
  await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: options.parallel ? "PARALLEL" : "SEQUENTIAL",
    recipients: people.map((person) => ({ ...person, type: "SIGNER" as const, documentIds: [added.envelopeDocumentId] })),
  });
  await autoPlaceSignatureFields(staff.ctx, { envelopeId });
  const rows = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId }, select: { id: true, email: true } });
  const recipientId = rows.find((row) => row.email?.toLowerCase() === email.toLowerCase())!.id;
  const otherRecipientId = rows.find((row) => row.email === OTHER_EMAIL)?.id ?? "";
  const signature = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { envelopeId, recipientId, type: "SIGNATURE" } });
  for (const [index, extra] of (options.extra ?? []).entries()) {
    await db.esigningDocumentFieldDefinition.create({
      data: {
        workspaceId: signature.workspaceId,
        envelopeId,
        documentId: signature.documentId,
        recipientId,
        type: extra === "OPTIONAL_TEXT" ? "TEXT" : extra,
        required: extra !== "OPTIONAL_TEXT",
        label: "ZZ UX TEST box " + index,
        pageNumber: signature.pageNumber,
        xPercent: signature.xPercent,
        yPercent: 0.1 + index * 0.1,
        widthPercent: signature.widthPercent,
        heightPercent: signature.heightPercent,
        sortOrder: 90 + index,
      },
    });
  }
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: options.requiresAccessCode ? "EMAIL" : "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  });
  await sendEnvelope(staff.ctx, { envelopeId });
  if (options.requiresAccessCode) await askForCode(recipientId);
  const fields = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId, recipientId }, select: { id: true, type: true } });
  const idsOf = (type: string) => fields.filter((field) => field.type === type).map((field) => field.id);
  return { staff, email, envelopeId, recipientId, otherRecipientId, idsOf };
}

export type SelfSignTest = Awaited<ReturnType<typeof selfSignEnvelope>>;
