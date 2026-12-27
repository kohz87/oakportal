import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { getJob } from "@/lib/jobs/get-job";
import { registerCoreJobs } from "@/lib/jobs/register-core-jobs";
import { readStoredFile } from "@/lib/storage/read-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { autoPlaceSignatureFields } from "@/server/esigning/auto-place-signature-fields";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { checkUploadedPdf } from "@/server/esigning/public/check-uploaded-pdf";
import { buildDownloadUrl } from "@/server/esigning/public/build-download-url";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { hashAccessCode } from "@/server/esigning/public/hash-access-code";
import { loadCertificateView } from "@/server/esigning/public/load-certificate-view";
import { certificateCtx } from "@/server/esigning/public/public-ctx-for-certificate";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { readSignedDownload } from "@/server/esigning/public/read-signed-download";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveCertificateById } from "@/server/esigning/public/resolve-certificate-by-id";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { verifyAccessCode } from "@/server/esigning/public/verify-access-code";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { requestAccessCode } from "@/server/esigning/public/request-access-code";
import { POST as signRoute } from "@/app/(public)/s/[token]/sign/route";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeDocumentVisibility } from "@/server/esigning/set-envelope-document-visibility";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { updateEnvelopeDraft } from "@/server/esigning/update-envelope-draft";
import { validateEnvelopeForSend } from "@/server/esigning/validate-envelope-for-send";
import { askForCode } from "./helpers/ask-for-code";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { keepFieldsOff } from "./helpers/keep-fields-off";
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
  // The completion notices stay in the outbox: a test never sends mail.
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});
afterAll(() => {
  delete process.env.APP_PUBLIC_URL;
});

type Staff = Awaited<ReturnType<typeof makeVaultUser>>;

async function pdf(): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.addPage([595, 842]);
  return doc.save();
}

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const tokenFrom = (url: string) => decodeURIComponent(url.slice(url.lastIndexOf("/s/") + 3));

async function upload(staff: Staff, envelopeId: string, name: string, visibility: "EVERYONE" | "SIGNERS_ONLY" = "EVERYONE") {
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name, bytes: await pdf() } },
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

// Signs as one recipient the way the public routes do: resolve the token, consent, submit.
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

async function mailTo(workspaceId: string, address: string) {
  const rows = await db.outboxEmail.findMany({ where: { workspaceId, to: { has: address } }, orderBy: { createdAt: "desc" } });
  return rows[0]?.textBody ?? "";
}

describe("e-signing flow, from send to certificate check", () => {
  it("signs two signers in order, completes, issues and files the copies, and verifies the PDF hash", { timeout: 120_000 }, async () => {
    const staff = await makeVaultUser("esign-flow", GRANTS);
    const ctx = staff.ctx;
    try {
      const { envelopeId } = await createEnvelopeDraft(ctx, { title: "Engagement letter 2026", companyId: staff.company.id });
      const docA = await upload(staff, envelopeId, "Engagement letter.pdf");
      const docB = await upload(staff, envelopeId, "Side letter.pdf", "SIGNERS_ONLY");
      const set = await setEnvelopeRecipients(ctx, {
        envelopeId,
        signingOrder: "SEQUENTIAL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [docA, docB] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [docA] },
          { name: "Accounts desk", email: "accounts@kopi.example", type: "CC", documentIds: [] },
        ],
      });
      const [mei, ravi] = set.recipients;
      await autoPlaceSignatureFields(ctx, { envelopeId });
      await keepFieldsOff(ctx, envelopeId, ravi!.id, docB);
      await delivery(staff, envelopeId);
      expect((await validateEnvelopeForSend(ctx, { envelopeId })).ok).toBe(true);
      const sent = await sendEnvelope(ctx, { envelopeId });
      expect(sent.links.map((l) => l.recipientId)).toEqual([mei!.id]);

      const first = await signWithLink(sent.links[0]!.url, "Mei Ling Tan", new Date());
      expect(first.completed).toBe(false);
      const second = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: ravi!.id } });
      expect(second.status).toBe("NOTIFIED");
      expect(second.accessTokenHash).not.toBeNull();
      const ravisLink = await getRecipientLink(ctx, { envelopeId, recipientId: ravi!.id });
      const last = await signWithLink(ravisLink.url, "Ravi Kumar", new Date());
      expect(last.completed).toBe(true);

      const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
      expect(envelope.status).toBe("COMPLETED");
      expect(envelope.pdfGenerationStatus).toBe("COMPLETED");
      expect(envelope.currentArtifactVersion).toBe(1);

      const artifacts = await db.esigningIssuedArtifact.findMany({ where: { envelopeId } });
      const signedA = artifacts.find((a) => a.documentId === docA && a.kind === "SIGNED_DOCUMENT")!;
      const signedB = artifacts.find((a) => a.documentId === docB && a.kind === "SIGNED_DOCUMENT")!;
      const certificate = artifacts.find((a) => a.kind === "CERTIFICATE")!;
      expect(artifacts).toHaveLength(5);
      for (const artifact of artifacts) expect(artifact.sha256).toMatch(/^[0-9a-f]{64}$/);
      const stored = await readStoredFile(ctx, signedA.storedFileId);
      expect(sha(stored.bytes)).toBe(signedA.sha256);
      expect(sha((await readStoredFile(ctx, certificate.storedFileId)).bytes)).toBe(certificate.sha256);

      const vault = await db.document.findMany({ where: { workspaceId: staff.workspaceId, companyId: staff.company.id } });
      // Only the signed documents are filed, each as its combined copy (signed pages, then the certificate pages). The certificate is not a vault document of its own.
      expect(vault.map((d) => d.documentType)).toEqual(["E-signed document", "E-signed document"]);
      const pageCount = async (fileId: string) => (await PDFDocument.load((await readStoredFile(ctx, fileId)).bytes)).getPageCount();
      const certificatePages = await pageCount(certificate.storedFileId);
      for (const signedCopy of [signedA, signedB]) {
        const combined = artifacts.find((a) => a.documentId === signedCopy.documentId && a.kind === "DOCUMENT_WITH_CERTIFICATE")!;
        const filed = vault.find((d) => d.fileId === combined.storedFileId);
        expect(filed).toBeDefined();
        expect(await pageCount(combined.storedFileId)).toBe((await pageCount(signedCopy.storedFileId)) + certificatePages);
      }

      const resolved = await resolveCertificateById(envelope.certificateId);
      expect(resolved).toEqual({ workspaceId: staff.workspaceId, envelopeId });
      const view = await loadCertificateView(certificateCtx(resolved!.workspaceId, resolved!.envelopeId));
      expect(view.status).toBe("COMPLETED");
      expect(view.signers.map((s) => s.name)).toEqual(["Mei Ling Tan", "Ravi Kumar"]);
      expect(view.documents.find((d) => d.fileName === "Engagement letter.pdf")?.signedSha256).toBe(signedA.sha256);
      const check = certificateCtx(staff.workspaceId, envelopeId);
      expect((await checkUploadedPdf(check, stored.bytes)).matched).toBe(true);
      expect((await checkUploadedPdf(check, new Uint8Array([...stored.bytes, 0]))).matched).toBe(false);

      // The outcome of each completion mail is on the trail, and the envelope page reads it.
      const shown = await getEnvelope(ctx, { envelopeId });
      expect(shown.events.filter((e) => e.mail === "completion").map((e) => [e.action, e.notEmailed, e.recipientId !== null])).toEqual([
        ["EMAIL_FAILED", true, true],
        ["EMAIL_FAILED", true, true],
        ["EMAIL_FAILED", true, true],
        // The sender, who is not on the envelope.
        ["EMAIL_FAILED", true, false],
      ]);
      expect(shown).toMatchObject({ pdfGenerationStatus: "COMPLETED", pdfGenerationAttempts: 1, currentArtifactVersion: 1 });

      // Mail: the files are attached; the signers-only side letter goes to Mei and the sender alone.
      const meiMail = await mailTo(staff.workspaceId, "mei.ling@kopi.example");
      const raviMail = await mailTo(staff.workspaceId, "ravi.kumar@kopi.example");
      expect(meiMail).toContain("is complete: the 2 documents are fully signed");
      expect(raviMail).toContain("is complete: the document is fully signed");
      const senderEmail = (await db.user.findUniqueOrThrow({ where: { id: staff.userId }, select: { email: true } })).email;
      const attached = async (address: string) => {
        const row = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, to: { has: address } } });
        return (row.attachments as { name: string }[]).map((file) => file.name).sort();
      };
      const both = ["Engagement letter (signed).pdf", "Side letter (signed).pdf"];
      expect(await attached("mei.ling@kopi.example")).toEqual(both);
      expect(await attached(senderEmail)).toEqual(both);
      expect(await attached("ravi.kumar@kopi.example")).toEqual(["Engagement letter (signed).pdf"]);
      expect(await attached("accounts@kopi.example")).toEqual(["Engagement letter (signed).pdf"]);

      // The combined file is genuine too.
      const combinedA = artifacts.find((a) => a.documentId === docA && a.kind === "DOCUMENT_WITH_CERTIFICATE")!;
      const combinedBytes = (await readStoredFile(ctx, combinedA.storedFileId)).bytes;
      expect((await checkUploadedPdf(check, combinedBytes)).matched).toBe(true);
      expect((await checkUploadedPdf(check, new Uint8Array([...combinedBytes, 0]))).matched).toBe(false);

      // Links in mails already sent (and for files too large to attach) still serve the file.
      const q = new URL(buildDownloadUrl("https://sign.kopi.example", envelope.certificateId, signedA.id, Date.now()));
      expect(q.pathname).toBe("/verify/" + envelope.certificateId + "/download");
      const download = {
        certificateId: envelope.certificateId,
        artifactId: q.searchParams.get("a") ?? "",
        expiresAt: q.searchParams.get("x") ?? "",
        signature: q.searchParams.get("s") ?? "",
      };
      const got = await readSignedDownload({ ...download, now: new Date() });
      expect(got && sha(got.bytes)).toBe(signedA.sha256);
      expect(await readSignedDownload({ ...download, signature: "x".repeat(43), now: new Date() })).toBeNull();
      expect(await readSignedDownload({ ...download, now: new Date(Date.now() + 8 * 24 * 3600 * 1000) })).toBeNull();
      expect(await readSignedDownload({ ...download, artifactId: signedB.id, now: new Date() })).toBeNull();
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("locks the one-time code after five wrong tries", async () => {
    const staff = await makeVaultUser("esign-otp", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "NDA", companyId: staff.company.id });
      const doc = await upload(staff, envelopeId, "NDA.pdf");
      const { recipients } = await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc] }],
      });
      const id = recipients[0]!.id;
      await autoPlaceSignatureFields(staff.ctx, { envelopeId });
      await delivery(staff, envelopeId);
      await sendEnvelope(staff.ctx, { envelopeId });
      await askForCode(id);
      await db.esigningEnvelopeRecipient.update({
        where: { id },
        data: { accessCodeHash: hashAccessCode("123456", id), accessCodeExpiresAt: new Date(Date.now() + 600000), accessCodeAttempts: 0 },
      });
      const ctx = publicSigningCtx(staff.workspaceId, "Mei Ling Tan", id);
      const tries: string[] = [];
      for (let i = 0; i < 5; i++) {
        const result = await verifyAccessCode(ctx, { recipientId: id, code: "000000", ip, userAgent, now: new Date() });
        tries.push(result.kind === "wrong" ? "wrong:" + result.attemptsLeft : result.kind);
      }
      expect(tries).toEqual(["wrong:4", "wrong:3", "wrong:2", "wrong:1", "locked"]);
      const right = await verifyAccessCode(ctx, { recipientId: id, code: "123456", ip, userAgent, now: new Date() });
      expect(right.kind).toBe("locked");
      const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: "ACCESS_CODE_LOCKED" } });
      expect(events).toHaveLength(1);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("stops the envelope when a signer declines and tells the sender", async () => {
    const staff = await makeVaultUser("esign-decline", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer", companyId: staff.company.id });
      const doc = await upload(staff, envelopeId, "Share transfer.pdf");
      const { recipients } = await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "SEQUENTIAL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [doc] },
        ],
      });
      await autoPlaceSignatureFields(staff.ctx, { envelopeId });
      await delivery(staff, envelopeId);
      const sent = await sendEnvelope(staff.ctx, { envelopeId });
      const link = (await resolveSigningToken(tokenFrom(sent.links[0]!.url)))!;
      const ctx = publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId);
      await declineToSign(ctx, {
        envelopeId,
        recipientId: link.recipientId, sessionVersion: await sessionVersionOf(link.recipientId),
        reason: "The price is wrong",
        accessVerified: false,
        ip,
        userAgent,
        now: new Date(),
      });
      expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).status).toBe("DECLINED");
      expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipients[0]!.id } })).status).toBe("DECLINED");
      const ravi = publicSigningCtx(staff.workspaceId, "Ravi Kumar", recipients[1]!.id);
      await expect(
        submitSignature(ravi, {
          envelopeId,
          recipientId: recipients[1]!.id,
          signatureDataUrl: PNG_DATA_URL,
          inputs: await appliedBoxes(recipients[1]!.id),
          accessVerified: false,
          ip,
          userAgent,
          now: new Date(),
        }),
      ).rejects.toBeInstanceOf(ConflictError);
      const sender = await db.user.findFirstOrThrow({ where: { id: staff.userId } });
      const mail = await mailTo(staff.workspaceId, sender.email);
      expect(mail).toContain("Mei Ling Tan declined to sign Share transfer");
      expect(mail).toContain("The price is wrong");
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("keeps the events of a removed recipient and frees their email", async () => {
    const staff = await makeVaultUser("esign-removed", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Board resolution", companyId: staff.company.id });
      const doc = await upload(staff, envelopeId, "Resolution.pdf");
      const person = (name: string, email: string) => ({ name, email, type: "SIGNER" as const, documentIds: [doc] });
      const first = await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [person("Mei Ling Tan", "mei.ling@kopi.example"), person("Ravi Kumar", "ravi.kumar@kopi.example"), person("Priya Nair", "priya@kopi.example")],
      });
      const [mei, ravi, priya] = first.recipients;
      await db.esigningEnvelopeEvent.create({ data: { workspaceId: staff.workspaceId, envelopeId, recipientId: ravi!.id, action: "ACCESS_CODE_SENT" } });
      await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [{ id: mei!.id, ...person("Mei Ling Tan", "mei.ling@kopi.example") }],
      });
      const kept = await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: ravi!.id } });
      expect(kept.removedAt).not.toBeNull();
      expect(kept.email).toBeNull();
      expect(await db.esigningEnvelopeEvent.count({ where: { recipientId: ravi!.id } })).toBeGreaterThanOrEqual(2);
      expect(await db.esigningEnvelopeRecipient.count({ where: { id: priya!.id } })).toBe(0);
      const view = await getEnvelope(staff.ctx, { envelopeId });
      expect(view.recipients.map((r) => r.id)).toEqual([mei!.id]);
      expect(view.recipients[0]).toMatchObject({ address: null, contactId: null, officerId: null });
      expect(view.documents[0]).toMatchObject({ sourceKind: "UPLOAD", visibility: "EVERYONE" });
      expect(view.documents[0]?.sourceId).toBeTruthy();
      // The same address can be added again.
      await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [{ id: mei!.id, ...person("Mei Ling Tan", "mei.ling@kopi.example") }, person("Ravi Kumar", "ravi.kumar@kopi.example")],
      });
      expect((await getEnvelope(staff.ctx, { envelopeId })).recipients).toHaveLength(2);
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("changes a draft's visibility, title and company, and registers the e-signing jobs", async () => {
    const staff = await makeVaultUser("esign-draft", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Old title", companyId: staff.company.id });
      const doc = await upload(staff, envelopeId, "Letter.pdf");
      await setEnvelopeDocumentVisibility(staff.ctx, { envelopeId, envelopeDocumentId: doc, visibility: "SIGNERS_ONLY" });
      await updateEnvelopeDraft(staff.ctx, { envelopeId, title: "New title", companyId: null, message: "Please sign." });
      const view = await getEnvelope(staff.ctx, { envelopeId });
      expect(view).toMatchObject({ title: "New title", companyId: null, message: "Please sign." });
      expect(view.documents[0]?.visibility).toBe("SIGNERS_ONLY");
      await updateEnvelopeDraft(staff.ctx, { envelopeId, companyId: staff.company.id });
      expect((await getEnvelope(staff.ctx, { envelopeId })).companyName).toBe("Kopi Lane Holdings Pte. Ltd.");
      registerCoreJobs();
      expect(getJob("esigning-reminders")?.cronExpr).toBe("0 10 * * *");
      expect(getJob("esigning-expiry")?.cronExpr).toBe("*/30 * * * *");
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });

  it("posts typed answers through the sign route, and refuses decline and code resets before the code is passed", async () => {
    const staff = await makeVaultUser("esign-route", GRANTS);
    try {
      const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Lease", companyId: staff.company.id });
      const doc = await upload(staff, envelopeId, "Lease.pdf");
      const other = await upload(staff, envelopeId, "Harbourline side letter.pdf", "SIGNERS_ONLY");
      const { recipients } = await setEnvelopeRecipients(staff.ctx, {
        envelopeId,
        signingOrder: "PARALLEL",
        recipients: [
          { name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc] },
          { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", type: "SIGNER", documentIds: [other] },
        ],
      });
      const meiId = recipients[0]!.id;
      const box = { page: 1, x: 0.1, y: 0.1, width: 0.3, height: 0.05, required: true };
      await setEnvelopeFields(staff.ctx, {
        envelopeId,
        fields: [
          { envelopeDocumentId: doc, recipientId: meiId, type: "SIGNATURE", ...box },
          { envelopeDocumentId: doc, recipientId: meiId, type: "TEXT", label: "Job title", ...box, y: 0.3 },
          { envelopeDocumentId: other, recipientId: recipients[1]!.id, type: "SIGNATURE", ...box },
        ],
      });
      await delivery(staff, envelopeId);
      const sent = await sendEnvelope(staff.ctx, { envelopeId });
      await askForCode(meiId);
      const token = tokenFrom(sent.links.find((l) => l.recipientId === meiId)!.url);
      const link = (await resolveSigningToken(token))!;
      const ctx = publicSigningCtx(link.workspaceId, "Mei Ling Tan", meiId);
      // Consent now needs the code too; this test is about the later steps, so it records consent as if the code had been passed.
      await recordConsent(ctx, { recipientId: meiId, sessionVersion: await sessionVersionOf(meiId), envelopeId, accessVerified: true, ip, userAgent, now: new Date() });

      const text = await db.esigningDocumentFieldDefinition.findFirstOrThrow({ where: { recipientId: meiId, type: "TEXT" } });
      const post = (form: Record<string, string>, cookie = "") => {
        const body = new URLSearchParams(form).toString();
        const headers = { "content-type": "application/x-www-form-urlencoded", "content-length": String(body.length), cookie };
        return signRoute(new Request("https://sign.kopi.example/s/" + token + "/sign", { method: "POST", headers, body }), {
          params: Promise.resolve({ token }),
        });
      };

      // The code has not been passed yet: no decline, no signing.
      await expect(
        declineToSign(ctx, { envelopeId, recipientId: meiId, sessionVersion: await sessionVersionOf(meiId), reason: "Not mine", accessVerified: false, ip, userAgent, now: new Date() }),
      ).rejects.toBeInstanceOf(ConflictError);
      const boxes = await appliedBoxes(meiId, "field-");
      const early = await post({ ...boxes, signature: PNG_DATA_URL, ["field-" + text.id]: "Director" });
      expect(early.status, await early.clone().text()).toBe(303);
      expect(early.headers.get("location")).toContain("msg=session");

      // Five wrong tries lock the code; asking for a new code cannot reset the count.
      await db.esigningEnvelopeRecipient.update({
        where: { id: meiId },
        data: { accessCodeHash: hashAccessCode("123456", meiId), accessCodeExpiresAt: new Date(Date.now() + 600000), accessCodeAttempts: 0 },
      });
      const parallel = await Promise.all(
        Array.from({ length: 8 }, () => verifyAccessCode(ctx, { recipientId: meiId, code: "000000", ip, userAgent, now: new Date() })),
      );
      expect(parallel.filter((r) => r.kind === "wrong").length).toBeLessThanOrEqual(4);
      expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: meiId } })).accessCodeAttempts).toBe(5);
      await expect(requestAccessCode(ctx, { recipientId: meiId, ip })).rejects.toBeInstanceOf(ConflictError);
      expect((await verifyAccessCode(ctx, { recipientId: meiId, code: "123456", ip, userAgent, now: new Date() })).kind).toBe("locked");

      // Without the code requirement the typed answer posts with the form and is saved.
      await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { requiresAccessCode: false } });
      const res = await post({ ...boxes, signature: PNG_DATA_URL, ["field-" + text.id]: "Director" });
      expect(res.status, await res.clone().text()).toBe(303);
      expect(res.headers.get("location")).toContain("msg=signed");
      const saved = await db.esigningDocumentFieldValue.findFirstOrThrow({ where: { fieldDefinitionId: text.id } });
      expect(saved.value).toBe("Director");
    } finally {
      await deleteTestWorkspace(db, staff.workspaceId);
    }
  });
});
