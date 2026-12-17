import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadCertificateView } from "@/server/esigning/public/load-certificate-view";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { appliedBoxes } from "./helpers/applied-boxes";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterAll(() => {
  delete process.env.APP_PUBLIC_URL;
});

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

async function build(label: string, requiresAccessCode: boolean) {
  const staff = await makeVaultUser(label, GRANTS);
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Loan pack", companyId: staff.company.id });
  const add = async (name: string, visibility: "EVERYONE" | "SIGNERS_ONLY") =>
    (await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name, bytes: await pdf() } }, visibility })).envelopeDocumentId;
  const open = await add("Facility letter.pdf", "EVERYONE");
  const secret = await add("Loan agreement - Mei Ling Tan.pdf", "SIGNERS_ONLY");
  await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", requiresAccessCode, documentIds: [open, secret] }],
  });
  await autoPlaceSignatureFields(staff.ctx, { envelopeId });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "SHARE_LINK", expiresAt: null, remindersEnabled: false,
    notifySignersOnCompletion: false, copyCcOnCompletion: false, attachCertificate: false, saveToSharePoint: false,
  });
  const sent = await sendEnvelope(staff.ctx, { envelopeId });
  const url = sent.links[0]!.url;
  const link = (await resolveSigningToken(decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3))))!;
  return { staff, envelopeId, link, ctx: publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId) };
}

describe("e-signing public privacy", () => {
  it("refuses consent until the access code was passed, and records nothing", async () => {
    const t = await build("esign-consent-code", true);
    try {
      const input = { recipientId: t.link.recipientId, envelopeId: t.envelopeId, ip: "203.0.113.7", userAgent: "vitest", now: new Date() };
      await expect(recordConsent(t.ctx, { ...input, accessVerified: false })).rejects.toBeInstanceOf(ConflictError);
      const row = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.link.recipientId } });
      expect(row.consentedAt).toBeNull();
      expect(row.consentIp).toBeNull();
      await recordConsent(t.ctx, { ...input, accessVerified: true });
      expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.link.recipientId } })).consentedAt).not.toBeNull();
    } finally {
      await deleteTestWorkspace(db, t.staff.workspaceId);
    }
  });

  it("keeps the names of signers-only documents off the public certificate page", async () => {
    const t = await build("esign-cert-names", false);
    try {
      await recordConsent(t.ctx, { recipientId: t.link.recipientId, envelopeId: t.envelopeId, ip: null, userAgent: null, now: new Date(), accessVerified: true });
      const done = await submitSignature(t.ctx, {
        envelopeId: t.envelopeId, recipientId: t.link.recipientId, signatureDataUrl: PNG_DATA_URL, inputs: await appliedBoxes(t.link.recipientId),
        accessVerified: true, ip: null, userAgent: null, now: new Date(),
      });
      expect(done.completed).toBe(true);
      const view = await loadCertificateView(certificateCtx(t.staff.workspaceId, t.envelopeId));
      const names = view.documents.map((d) => d.fileName);
      expect(names).toContain("Facility letter.pdf");
      expect(names.join("|")).not.toContain("Loan agreement");
      expect(view.documents).toHaveLength(2);
      expect(view.documents.every((d) => d.signedSha256 !== null)).toBe(true);
    } finally {
      await deleteTestWorkspace(db, t.staff.workspaceId);
    }
  });
});
