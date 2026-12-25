import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument, degrees } from "pdf-lib";
import { db } from "@/lib/db/client";
import { readStoredFile } from "@/lib/storage/read-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { checkUploadedPdf } from "@/server/esigning/public/check-uploaded-pdf";
import { finishEnvelopeCompletion } from "@/server/esigning/public/finish-envelope-completion";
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
const MARKS = /[⁦-⁩]/g;

// Two pages: a portrait A4 page and a second page turned by 90 degrees.
async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595.28, 841.89]);
  doc.addPage([595.28, 841.89]).setRotation(degrees(90));
  return doc.save();
}

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const tokenFrom = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));

// The text of each page, with the bidi marks removed and the items joined with spaces.
async function pageTexts(bytes: Uint8Array): Promise<string[]> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, verbosity: 0 }).promise;
  const texts: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const content = await (await doc.getPage(n)).getTextContent();
    texts.push(content.items.map((item) => ("str" in item ? item.str : "")).join(" ").replace(MARKS, ""));
  }
  return texts;
}

const count = (text: string, needle: string) => text.split(needle).length - 1;

async function upload(staff: Awaited<ReturnType<typeof makeVaultUser>>, envelopeId: string, name: string) {
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name, bytes: await pdf() } },
    visibility: "EVERYONE",
  });
  return added.envelopeDocumentId;
}

async function delivery(staff: Awaited<ReturnType<typeof makeVaultUser>>, envelopeId: string) {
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

// Signs as the one recipient the way the public routes do: resolve the token, consent, submit.
async function signWithLink(url: string, name: string, now: Date) {
  const link = await resolveSigningToken(tokenFrom(url));
  if (!link) throw new Error("The link did not resolve");
  const ctx = publicSigningCtx(link.workspaceId, name, link.recipientId);
  await recordConsent(ctx, { recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId), envelopeId: link.envelopeId, ip, userAgent, now });
  return submitSignature(ctx, {
    envelopeId: link.envelopeId,
    recipientId: link.recipientId,
    signatureDataUrl: PNG_DATA_URL,
    inputs: await appliedBoxes(link.recipientId),
    accessVerified: false,
    ip,
    userAgent,
    now,
  });
}

// One envelope with one document, sent to one signer who signs it, so it completes.
async function completeOneSigner(staff: Awaited<ReturnType<typeof makeVaultUser>>) {
  const ctx = staff.ctx;
  const { envelopeId } = await createEnvelopeDraft(ctx, { title: "ZZ UX TEST letter", companyId: staff.company.id });
  await upload(staff, envelopeId, "ZZ UX TEST letter.pdf");
  await setEnvelopeRecipients(ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [{ name: "ZZ UX TEST Signer", email: "signer@example.test", type: "SIGNER", documentIds: [] }],
  });
  await autoPlaceSignatureFields(ctx, { envelopeId });
  await delivery(staff, envelopeId);
  const sent = await sendEnvelope(ctx, { envelopeId });
  const signed = await signWithLink(sent.links[0]!.url, "ZZ UX TEST Signer", new Date());
  expect(signed.completed).toBe(true);
  return envelopeId;
}

let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-page-id-"));
  process.env.STORAGE_PATH = storageDir;
  // The completion notices stay in the outbox: a test never sends mail.
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
});

afterAll(async () => {
  await rm(storageDir, { recursive: true, force: true });
});

describe("certificate ID on the signed pages, and the file check", () => {
  it("stamps the certificate ID on every signed page and the file check still matches", async () => {
    const staff = await makeVaultUser("esign-page-id", GRANTS);
    try {
      const envelopeId = await completeOneSigner(staff);
      const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
      const id = envelope.certificateId;
      const artifact = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "SIGNED_DOCUMENT" } });
      const original = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId } });
      const signedBytes = (await readStoredFile(staff.ctx, artifact.storedFileId)).bytes;
      if (!original.storedFileId) throw new Error("The source document is not stored.");
      const originalBytes = (await readStoredFile(staff.ctx, original.storedFileId)).bytes;

      const pages = await pageTexts(signedBytes);
      expect(pages).toHaveLength(2);
      for (const text of pages) expect(count(text, "Certificate ID: " + id)).toBe(1);

      expect(sha(signedBytes)).toBe(artifact.sha256);
      expect(sha(originalBytes)).toBe(original.originalHash);
      expect(artifact.sha256).not.toBe(original.originalHash);

      const view = await loadCertificateView(certificateCtx(staff.workspaceId, envelopeId));
      expect(view.documents[0]?.signedSha256).toBe(artifact.sha256);

      const certificate = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "CERTIFICATE" } });
      const certificateText = (await pageTexts((await readStoredFile(staff.ctx, certificate.storedFileId)).bytes)).join("").replace(/\s+/g, "");
      expect(certificateText).toContain(artifact.sha256);

      const check = certificateCtx(staff.workspaceId, envelopeId);
      expect((await checkUploadedPdf(check, signedBytes)).matched).toBe(true);
      expect((await checkUploadedPdf(check, new Uint8Array([...signedBytes, 0]))).matched).toBe(false);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("keeps one ID line per page in the file with the certificate", async () => {
    const staff = await makeVaultUser("esign-page-id-combined", GRANTS);
    try {
      const envelopeId = await completeOneSigner(staff);
      const id = (await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).certificateId;
      const signedCount = 2;
      const combined = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "DOCUMENT_WITH_CERTIFICATE" } });
      const certificate = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId, kind: "CERTIFICATE" } });
      const combinedBytes = (await readStoredFile(staff.ctx, combined.storedFileId)).bytes;
      const certificateBytes = (await readStoredFile(staff.ctx, certificate.storedFileId)).bytes;

      const pages = await pageTexts(combinedBytes);
      const certificatePages = await pageTexts(certificateBytes);
      expect(pages).toHaveLength(signedCount + certificatePages.length);
      for (const text of pages.slice(0, signedCount)) expect(count(text, "Certificate ID: " + id)).toBe(1);
      certificatePages.forEach((text, index) => {
        expect(count(pages[signedCount + index]!, "Certificate ID: " + id)).toBe(count(text, "Certificate ID: " + id));
      });

      expect((await checkUploadedPdf(certificateCtx(staff.workspaceId, envelopeId), combinedBytes)).matched).toBe(true);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);

  it("does not remake the files of an envelope that is already done", async () => {
    const staff = await makeVaultUser("esign-page-id-done", GRANTS);
    try {
      const envelopeId = await completeOneSigner(staff);
      const before = await db.esigningIssuedArtifact.findMany({ where: { envelopeId }, select: { id: true, sha256: true } });
      expect(await finishEnvelopeCompletion(staff.ctx, envelopeId)).toBe("skipped");
      const after = await db.esigningIssuedArtifact.findMany({ where: { envelopeId }, select: { id: true, sha256: true } });
      expect(after).toHaveLength(before.length);
      expect(after.map((a) => [a.id, a.sha256]).sort()).toEqual(before.map((a) => [a.id, a.sha256]).sort());
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  }, 120_000);
});
