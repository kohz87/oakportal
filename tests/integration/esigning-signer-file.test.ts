import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { loadSignerDocumentFile } from "@/server/esigning/public/load-signer-document-file";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { keepFieldsOff } from "./helpers/keep-fields-off";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"],
  ["esigning", "READ"],
  ["esigning", "UPDATE"],
  ["esigning", "APPROVE"],
];
// A small real PNG with visible ink (a 50x10 bar), so it passes the blank-signature check and can be stamped into the PDF.
const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";
const ip = "203.0.113.7";
const userAgent = "vitest";

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterAll(() => {
  delete process.env.APP_PUBLIC_URL;
});

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

type Staff = Awaited<ReturnType<typeof makeVaultUser>>;

async function upload(staff: Staff, envelopeId: string, name: string, visibility: "EVERYONE" | "SIGNERS_ONLY") {
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name, bytes: await makePdfBytes(["Made-up retainer text for " + name]) } },
    visibility,
  });
  return added.envelopeDocumentId;
}

async function delivery(staff: Staff, envelopeId: string) {
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: "SHARE_LINK",
    expiresAt: null,
    remindersEnabled: false,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: true,
    attachCertificate: true,
    saveToSharePoint: false,
  });
}

describe("loadSignerDocumentFile access rules", () => {
  it("serves each signer only their assigned documents, while it is their turn or after they signed, and refuses a changed file", async () => {
    const staff = await makeVaultUser("esign-signer-file", GRANTS);
    try {
      const ctx = staff.ctx;
      const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Retainer agreement 2026", companyId: staff.company.id });
      const docA = await upload(staff, envelopeId, "Retainer agreement.pdf", "EVERYONE");
      const docB = await upload(staff, envelopeId, "Side letter.pdf", "SIGNERS_ONLY");
      const set = await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: "SEQUENTIAL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [docA, docB] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [docA] },
        ],
      });
      const [mei, ravi] = set.recipients;
      await autoPlaceSignatureFields(ctx, { envelopeId });
      await keepFieldsOff(ctx, envelopeId, ravi!.id, docB);
      await delivery(staff, envelopeId);
      expect((await validateEnvelopeForSend(ctx, { envelopeId })).ok).toBe(true);
      await sendEnvelope(ctx, { envelopeId });

      const meiCtx = publicSigningCtx(staff.workspaceId, "Mei Ling Tan", mei!.id);
      const raviCtx = publicSigningCtx(staff.workspaceId, "Ravi Kumar", ravi!.id);
      const now = new Date();
      const meiFile = (documentId: string, accessVerified = true) =>
        loadSignerDocumentFile(meiCtx, { recipientId: mei!.id, documentId, accessVerified, now });
      const raviFile = (documentId: string) => loadSignerDocumentFile(raviCtx, { recipientId: ravi!.id, documentId, accessVerified: true, now });

      // Before consent the signer is on the consent screen and sees nothing.
      expect(await meiFile(docA)).toBeNull();

      await recordConsent(meiCtx, { recipientId: mei!.id, sessionVersion: await sessionVersionOf(mei!.id), envelopeId, ip, userAgent, now });
      // Without the one-time code in this browser, nothing is served.
      expect(await meiFile(docA, false)).toBeNull();
      // Assigned documents are served with the bytes whose hash was taken at send.
      const rowA = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { id: docA } });
      const served = await meiFile(docA);
      expect(served?.name).toBe("Retainer agreement.pdf");
      expect(sha(served!.bytes)).toBe(rowA.originalHash);
      expect((await meiFile(docB))?.name).toBe("Side letter.pdf");
      // A made-up document id is refused.
      expect(await meiFile("does-not-exist")).toBeNull();
      // Ravi is waiting for Mei, so he sees nothing yet, even for a document assigned to him.
      expect(await raviFile(docA)).toBeNull();

      // Mei signs. She still sees her documents after signing.
      await submitSignature(meiCtx, {
        envelopeId,
        recipientId: mei!.id,
        signatureDataUrl: PNG_DATA_URL,
        inputs: await appliedBoxes(mei!.id),
        accessVerified: false,
        ip,
        userAgent,
        now,
      });
      expect(await meiFile(docA)).not.toBeNull();

      // Ravi's turn: he sees only the documents assigned to him.
      await recordConsent(raviCtx, { recipientId: ravi!.id, sessionVersion: await sessionVersionOf(ravi!.id), envelopeId, ip, userAgent, now });
      expect((await raviFile(docA))?.name).toBe("Retainer agreement.pdf");
      expect(await raviFile(docB)).toBeNull();

      // A stored file that no longer matches its hash is refused.
      await db.esigningEnvelopeDocument.update({ where: { id: docA }, data: { originalHash: "0".repeat(64) } });
      expect(await raviFile(docA)).toBeNull();
      await db.esigningEnvelopeDocument.update({ where: { id: docA }, data: { originalHash: rowA.originalHash } });

      // Ravi signs and the envelope completes: the signing file is no longer served to anyone.
      await submitSignature(raviCtx, {
        envelopeId,
        recipientId: ravi!.id,
        signatureDataUrl: PNG_DATA_URL,
        inputs: await appliedBoxes(ravi!.id),
        accessVerified: false,
        ip,
        userAgent,
        now,
      });
      expect(await raviFile(docA)).toBeNull();
      expect(await meiFile(docA)).toBeNull();
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});
