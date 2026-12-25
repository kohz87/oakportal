import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { findCompletedSigning } from "@/server/agreements/find-completed-signing";
import { findSendProblems } from "@/server/esigning/find-send-problems";
import { loadEnvelope } from "@/server/esigning/load-envelope";
import { loadSendSnapshot } from "@/server/esigning/load-send-snapshot";
import { finishEnvelopeCompletion } from "@/server/esigning/public/finish-envelope-completion";
import { retryEnvelopeCompletion } from "@/server/esigning/retry-envelope-completion";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { findSignedEnvelope } from "@/server/generation/find-signed-envelope";
import { loadSignedDates } from "@/server/generation/load-signed-dates";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { deleteVaultDocument } from "@/server/vault/delete-vault-document";
import { uploadVaultDocument } from "@/server/vault/upload-vault-document";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeDraftDocument } from "./helpers/make-draft-document";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { sentFieldEnvelope } from "./helpers/sent-field-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";
import { waitForLock } from "./helpers/wait-for-lock";

// A document or vault file behind an envelope that is changed, unlocked or deleted before or after signing. Every print differs, so a changed document always
// has another fingerprint. Made-up documents only.
const prints = vi.hoisted(() => ({ count: 0 }));
vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: bytesOf } = await import("./helpers/make-pdf-bytes");
  return { htmlToPdf: async () => bytesOf(["ZZ UX TEST printed copy " + ++prints.count]) };
});

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
  staff = await makeVaultUser("source-changes", [...SIGNING_GRANTS, ["generation", "READ"], ["generation", "UPDATE"], ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"], ["vault", "DELETE"]]);
});
afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  await deleteTestWorkspace(db, staff.workspaceId);
});

async function finalDocument(title: string) {
  const doc = await makeDraftDocument(staff.ctx, { companyId: staff.company.id, title, pdf: await makePdfBytes([title + " first copy"]) });
  await finaliseGeneratedDocument(staff.ctx, { documentId: doc.id });
  return doc.id;
}
const row = (id: string) => db.generatedDocument.findUniqueOrThrow({ where: { id } });
async function correct(documentId: string, options: { finalise: boolean }) {
  await unlockGeneratedDocument(staff.ctx, { documentId, reason: "ZZ typo" });
  await updateDocumentContent(staff.ctx, { documentId, revision: (await row(documentId)).revision, html: "<p>ZZ UX TEST corrected</p>" });
  if (options.finalise) await finaliseGeneratedDocument(staff.ctx, { documentId });
}
const envelopeWith = (generatedDocumentId: string, draft: boolean) =>
  sentFieldEnvelope(staff, {
    order: "PARALLEL",
    documents: [{ name: "ZZ Letter.pdf", source: { kind: "GENERATED", generatedDocumentId } }],
    signers: [{ name: "ZZ Ravi" }],
    fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }],
    draft,
  });
// What each of the three readers says: the date on the document's page, in the list, and for the agreement of the letter.
async function signedDays(documentId: string) {
  const doc = await row(documentId);
  return [(await findSignedEnvelope(staff.ctx, doc))?.completedAt ?? null, (await loadSignedDates(staff.ctx, [doc])).get(documentId) ?? null, (await findCompletedSigning(staff.ctx, documentId))?.completedAt ?? null];
}
const envelopeRow = (id: string) => db.esigningEnvelope.findUniqueOrThrow({ where: { id } });

describe("a document corrected while it is in a draft envelope", () => {
  it("shows as signed once everyone has signed the corrected text, and no longer after the next correction", async () => {
    const documentId = await finalDocument("ZZ UX TEST Letter");
    const t = await envelopeWith(documentId, true);
    await correct(documentId, { finalise: true });
    await sendEnvelope(staff.ctx, { envelopeId: t.envelopeId });
    expect(await signedDays(documentId)).toEqual([null, null, null]);
    await t.consent(0);
    await t.sign(0);
    const { completedAt } = await envelopeRow(t.envelopeId);
    expect(await signedDays(documentId)).toEqual([completedAt, completedAt, completedAt]);
    expect((await findSignedEnvelope(staff.ctx, await row(documentId)))?.signedFileId).not.toBeNull();

    // Unlocked again: what was signed is the old text, also once the new one is final.
    await unlockGeneratedDocument(staff.ctx, { documentId, reason: "ZZ again" });
    expect(await signedDays(documentId)).toEqual([null, null, null]);
    await finaliseGeneratedDocument(staff.ctx, { documentId });
    expect(await signedDays(documentId)).toEqual([null, null, null]);
  });
});

describe("a document changed after everyone has signed", () => {
  it("does not stop the signed files, and an envelope that is stuck recovers on the next try", async () => {
    const documentId = await finalDocument("ZZ UX TEST Deed");
    const t = await envelopeWith(documentId, false);
    await t.consent(0);
    await t.sign(0);
    // As it stood after a run that failed, with the document unlocked and changed in the meantime.
    await db.esigningIssuedArtifact.deleteMany({ where: { envelopeId: t.envelopeId } });
    await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 5, currentArtifactVersion: null, pdfGenerationError: "SOURCE_DIGEST_MISMATCH: ZZ Letter.pdf has changed since it was added to the envelope." } });
    await correct(documentId, { finalise: false });
    expect(await retryEnvelopeCompletion(staff.ctx, { envelopeId: t.envelopeId })).toEqual({ outcome: "done" });
    const { originalHash } = await db.esigningEnvelopeDocument.findUniqueOrThrow({ where: { id: t.documentIds[0]! } });
    const signed = await db.esigningIssuedArtifact.findFirstOrThrow({ where: { envelopeId: t.envelopeId, kind: "SIGNED_DOCUMENT" } });
    expect(signed.sourceDigests).toEqual({ original: originalHash });
    expect(await finishEnvelopeCompletion(staff.ctx, t.envelopeId)).toBe("skipped");
  });
});

describe("a vault file in the recycle bin", () => {
  it("can't be sent, by the wizard's check or by the send, and the answer names it", async () => {
    const vault = await uploadVaultDocument(staff.ctx, { file: { name: "ZZ UX TEST Passport.pdf", type: "application/pdf", bytes: await makePdfBytes(["ZZ UX TEST passport"]) }, companyId: staff.company.id, source: "STAFF" });
    const t = await sentFieldEnvelope(staff, {
      order: "PARALLEL",
      documents: [{ name: "kept", source: { kind: "VAULT", vaultDocumentId: vault.documentId } }, { name: "ZZ Upload.pdf" }],
      signers: [{ name: "ZZ Ravi" }],
      fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }, { signer: 0, doc: 1, type: "SIGNATURE" }],
      draft: true,
    });
    const problems = async () => findSendProblems(await loadSendSnapshot(staff.ctx, await loadEnvelope(staff.ctx, t.envelopeId))).map((one) => one.message);
    expect(await problems()).toEqual([]);
    const { fileName } = await db.esigningEnvelopeDocument.findUniqueOrThrow({ where: { id: t.documentIds[0]! } });
    await deleteVaultDocument(staff.ctx, { documentId: vault.documentId, reason: "ZZ UX TEST" });
    expect(await problems()).toEqual([fileName + " is in the recycle bin. Restore it, or take it out of this envelope."]);
    await expect(sendEnvelope(staff.ctx, { envelopeId: t.envelopeId })).rejects.toThrow(ValidationError);
    expect((await envelopeRow(t.envelopeId)).status).toBe("DRAFT");
  });

  it("is noticed when it goes into the bin while the envelope is being sent", async () => {
    const vault = await uploadVaultDocument(staff.ctx, { file: { name: "ZZ UX TEST Lease.pdf", type: "application/pdf", bytes: await makePdfBytes(["ZZ UX TEST lease"]) }, companyId: staff.company.id, source: "STAFF" });
    const t = await sentFieldEnvelope(staff, { order: "PARALLEL", documents: [{ name: "kept", source: { kind: "VAULT", vaultDocumentId: vault.documentId } }], signers: [{ name: "ZZ Ravi" }], fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }], draft: true });
    let sending: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT id FROM "EsigningEnvelope" WHERE id = ${t.envelopeId} FOR UPDATE`;
      sending = sendEnvelope(staff.ctx, { envelopeId: t.envelopeId }).then(() => "sent", (err: unknown) => err);
      await waitForLock(tx);
      await tx.document.update({ where: { id: vault.documentId }, data: { deletedAt: new Date() } });
    });
    expect(await sending).toBeInstanceOf(ConflictError);
    expect((await envelopeRow(t.envelopeId)).status).toBe("DRAFT");
  });
});

describe("the names of the files that come back", () => {
  it("says of a document nobody signed that it was sent for reading, everywhere the file goes", async () => {
    const t = await sentFieldEnvelope(staff, {
      title: "ZZ UX TEST Names",
      order: "PARALLEL",
      documents: [{ name: "ZZ Deed.pdf" }, { name: "ZZ Fee table.pdf", toRead: true }],
      signers: [{ name: "ZZ Ravi" }],
      fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }],
    });
    await t.consent(0);
    await t.sign(0);
    const artifacts = await db.esigningIssuedArtifact.findMany({ where: { envelopeId: t.envelopeId, documentId: { not: null } }, select: { storedFileId: true } });
    const files = await db.storedFile.findMany({ where: { id: { in: artifacts.map((one) => one.storedFileId) } }, select: { name: true } });
    const names = ["ZZ Deed (signed).pdf", "ZZ Fee table (sent for reading).pdf"];
    expect([...new Set(files.map((file) => file.name))].sort()).toEqual(names);
    const filed = await db.document.findMany({ where: { workspaceId: staff.workspaceId, fileName: { startsWith: "ZZ " }, documentType: "E-signed document" }, select: { fileName: true } });
    expect(filed.map((one) => one.fileName).filter((name) => names.includes(name)).sort()).toEqual(names);
  });
});
