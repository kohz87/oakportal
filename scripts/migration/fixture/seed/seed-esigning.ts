import type { Client } from "pg";
import { fxid, NOW, TENANT_ID } from "../lib/fixture-ids";
import { insertRows, type Row } from "../lib/insert-rows";
import { makeSamplePdf } from "../lib/make-sample-pdf";
import { sha256Hex as sha256 } from "../../../../src/server/vault/sha256-hex";
import { writeFixtureUpload } from "../lib/write-fixture-upload";

/** One completed two-signer envelope with fields, values, an event chain and issued PDFs. */
export async function seedEsigning(client: Client): Promise<void> {
  const envelopeId = fxid("env", 1);
  const documentId = fxid("envdoc", 1);
  const base = `${TENANT_ID}/esigning/${envelopeId}`;
  const originalPath = `${base}/original.pdf`;
  const signedPath = `${base}/signed.pdf`;
  const certificatePath = `${base}/certificate.pdf`;

  const original = await makeSamplePdf("Engagement letter (fixture)", [
    ["Kopi Lane Holdings Pte. Ltd.", "Made-up engagement letter for testing.", "Signature block below."],
    ["Page two: fees and scope (made-up).", "Signed by Mei Ling Tan and Daniel Ong Wei Jie."],
  ]);
  const signed = await makeSamplePdf("Engagement letter, signed (fixture)", [
    ["Kopi Lane Holdings Pte. Ltd.", "Signed electronically in this fixture.", "Signer 1: Mei Ling Tan"],
    ["Signer 2: Daniel Ong Wei Jie", "Certificate ID FX-CERT-0001"],
  ]);
  const certificate = await makeSamplePdf("Certificate of completion (fixture)", [
    ["Envelope FX-CERT-0001 completed 18 Nov 2026.", "Made-up certificate for testing."],
  ]);
  await writeFixtureUpload(originalPath, original);
  await writeFixtureUpload(signedPath, signed);
  await writeFixtureUpload(certificatePath, certificate);

  await insertRows(client, "esigning_envelopes", [{
    id: envelopeId, tenantId: TENANT_ID, createdById: fxid("user", 2),
    title: "Engagement letter: Kopi Lane Holdings (fixture)", emailSubject: "Please sign the engagement letter",
    message: "Made-up message for testing.", completion_copy_emails: ["ravi.pillai@fixture.example"],
    status: "COMPLETED", signingOrder: "SEQUENTIAL", expiresAt: null, reminderFrequencyDays: 3,
    reminderStartDays: 1, expiryWarningDays: 3, companyId: fxid("co", 1), certificateId: "FX-CERT-0001",
    completedAt: "2026-11-18 16:20:00", voidedAt: null, voidReason: null, pdfGenerationStatus: "COMPLETED",
    pdfGenerationAttempts: 1, pdfGenerationClaimedAt: null, pdfGenerationClaimId: null, pdfGenerationError: null,
    currentArtifactVersion: 1, autoFilingStatus: "NOT_REQUIRED", autoFilingAttempts: 0, autoFilingAvailableAt: null,
    autoFilingClaimedAt: null, autoFilingLeaseExpiresAt: null, autoFilingClaimToken: null, autoFilingError: null,
    consentVersion: "1.0", consentDisclosureSnapshot: { version: "1.0", text: "Made-up consent text" },
    metadata: {}, createdAt: NOW, updatedAt: NOW, deletedAt: null,
  }]);

  await insertRows(client, "esigning_envelope_documents", [{
    id: documentId, tenantId: TENANT_ID, envelopeId, fileName: "engagement-letter.pdf",
    originalFileName: "engagement-letter.pdf", storagePath: originalPath, signedStoragePath: signedPath,
    originalHash: sha256(original), signedHash: sha256(signed), pageCount: 2, sortOrder: 1,
    fileSize: original.length, createdAt: NOW, updatedAt: NOW, generated_document_id: fxid("gd", 2),
  }]);

  const recipients = [
    { n: 1, name: "Mei Ling Tan", email: "mei.ling.tan@fixture.example", order: 1, signedAt: "2026-11-17 10:05:00", color: "#2F6F5E" },
    { n: 2, name: "Daniel Ong Wei Jie", email: "daniel.ong@fixture.example", order: 2, signedAt: "2026-11-18 16:20:00", color: "#8A4B2A" },
  ];
  await insertRows(client, "esigning_envelope_recipients", recipients.map((r) => ({
    id: fxid("rcp", r.n), tenantId: TENANT_ID, envelopeId, type: "SIGNER", name: r.name, email: r.email,
    signingOrder: r.order, status: "SIGNED", accessMode: "EMAIL_LINK", accessTokenHash: null, sessionVersion: 1,
    accessCodeHash: null, consentedAt: r.signedAt, consentIp: "203.0.113.10", consentUserAgent: "Fixture browser",
    signedAt: r.signedAt, viewedAt: r.signedAt, declinedAt: null, declineReason: null, signedIp: "203.0.113.10",
    signedUserAgent: "Fixture browser", lastReminderAt: null, colorTag: r.color, createdAt: NOW, updatedAt: NOW,
  })));

  const fields: Row[] = [
    { id: fxid("fd", 1), recipientN: 1, type: "SIGNATURE", x: 60, y: 80, label: "Signature", sort: 1 },
    { id: fxid("fd", 2), recipientN: 1, type: "DATE_SIGNED", x: 60, y: 86, label: "Date", sort: 2 },
    { id: fxid("fd", 3), recipientN: 2, type: "SIGNATURE", x: 60, y: 60, label: "Signature", sort: 3 },
  ].map((f) => ({
    id: f.id, tenantId: TENANT_ID, envelopeId, documentId, recipientId: fxid("rcp", f.recipientN), type: f.type,
    pageNumber: 2, xPercent: f.x, yPercent: f.y, widthPercent: 30, heightPercent: 5, required: true,
    label: f.label, placeholder: null, sortOrder: f.sort, createdAt: NOW, updatedAt: NOW,
  }));
  await insertRows(client, "esigning_document_field_definitions", fields);

  await insertRows(client, "esigning_document_field_values", [
    { id: fxid("fv", 1), tenantId: TENANT_ID, fieldDefinitionId: fxid("fd", 1), recipientId: fxid("rcp", 1), value: "Mei Ling Tan", signatureStoragePath: null, revision: 1, filledAt: "2026-11-17 10:05:00", finalizedAt: "2026-11-18 16:20:00", createdAt: NOW, updatedAt: NOW },
    { id: fxid("fv", 2), tenantId: TENANT_ID, fieldDefinitionId: fxid("fd", 2), recipientId: fxid("rcp", 1), value: "2026-11-17", signatureStoragePath: null, revision: 1, filledAt: "2026-11-17 10:05:00", finalizedAt: "2026-11-18 16:20:00", createdAt: NOW, updatedAt: NOW },
    { id: fxid("fv", 3), tenantId: TENANT_ID, fieldDefinitionId: fxid("fd", 3), recipientId: fxid("rcp", 2), value: "Daniel Ong Wei Jie", signatureStoragePath: null, revision: 1, filledAt: "2026-11-18 16:20:00", finalizedAt: "2026-11-18 16:20:00", createdAt: NOW, updatedAt: NOW },
  ]);

  const events: [string, number | null, string][] = [
    ["CREATED", null, "2026-11-16 13:50:00"], ["SENT", null, "2026-11-16 14:05:00"],
    ["VIEWED", 1, "2026-11-17 09:58:00"], ["CONSENTED", 1, "2026-11-17 10:03:00"], ["SIGNED", 1, "2026-11-17 10:05:00"],
    ["VIEWED", 2, "2026-11-18 16:15:00"], ["CONSENTED", 2, "2026-11-18 16:18:00"], ["SIGNED", 2, "2026-11-18 16:20:00"],
    ["COMPLETED", null, "2026-11-18 16:20:00"],
  ];
  await insertRows(client, "esigning_envelope_events", events.map(([action, recipientN, at], i) => ({
    id: fxid("ev", i + 1), tenantId: TENANT_ID, envelopeId, recipientId: recipientN === null ? null : fxid("rcp", recipientN),
    action, ipAddress: recipientN === null ? null : "203.0.113.10", userAgent: null, metadata: {}, createdAt: at,
  })));

  await insertRows(client, "esigning_issued_artifacts", [
    { id: fxid("ia", 1), tenantId: TENANT_ID, envelopeId, documentId, version: 1, kind: "SIGNED_DOCUMENT", storagePath: signedPath, blake3: sha256(signed), byteSize: signed.length, rendererVersion: 1, sourceDigests: { original: sha256(original) }, createdAt: NOW },
    { id: fxid("ia", 2), tenantId: TENANT_ID, envelopeId, documentId, version: 1, kind: "CERTIFICATE", storagePath: certificatePath, blake3: sha256(certificate), byteSize: certificate.length, rendererVersion: 1, sourceDigests: { original: sha256(original) }, createdAt: NOW },
  ]);
}
