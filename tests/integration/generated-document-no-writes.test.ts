import "./load-test-env";
import { afterAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { storeFile } from "@/lib/storage/store-file";
import { finaliseGeneratedDocument } from "@/server/generation/finalise-generated-document";
import { unlockGeneratedDocument } from "@/server/generation/unlock-generated-document";
import { updateDocumentContent } from "@/server/generation/update-document-content";
import { getEditableDocument } from "@/server/generation/get-editable-document";
import { getGeneratedDocument } from "@/server/generation/get-generated-document";
import { listDocumentEnvelopes } from "@/server/generation/list-document-envelopes";
import { listGeneratedDocuments } from "@/server/generation/list-generated-documents";
import { readGeneratedDocx } from "@/server/generation/read-generated-docx";
import { readGeneratedPdf } from "@/server/generation/read-generated-pdf";
import { renameGeneratedDocument } from "@/server/generation/rename-generated-document";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeWorkspace } from "./helpers/make-workspace";
import { personCtx } from "./helpers/person-ctx";

const created: string[] = [];
const GRANTS: [string, PermissionAction][] = [
  ["generation", "READ"],
  ["generation", "UPDATE"],
  ["esigning", "READ"],
];
const PDF_BYTES = new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52]);
const SIGNED_AT = new Date("2026-11-18T04:05:00.000Z");
const OLD = new Date("2026-11-18T12:00:00.000Z");

// A finalized, signed document: its own PDF is missing, a signed copy was issued when the envelope completed.
async function signedDocument(label: string, grants: [string, PermissionAction][] = GRANTS) {
  const ws = await makeWorkspace(label);
  created.push(ws.id);
  const role = await makeRole(ws.id, grants);
  const user = await makeUser({ name: "Mei Ling Tan" });
  await makeMembership(user.id, ws.id, role.id);
  const ctx = personCtx(user.id, ws.id, role.id);
  const doc = await db.generatedDocument.create({
    data: {
      workspaceId: ws.id,
      title: "Resolutions_Kopi Lane Holdings",
      content: wrapDocumentHtml("<p>Kopi Lane Holdings approves the accounts.</p>"),
      status: "FINALIZED",
      finalizedAt: OLD,
      finalizedById: user.id,
      createdById: user.id,
    },
  });
  await db.generatedDocument.updateMany({ where: { id: doc.id }, data: { updatedAt: OLD } });
  const signedFile = await storeFile(ctx, { name: "Resolutions (signed).pdf", mimeType: "application/pdf", bytes: PDF_BYTES });
  const envelope = await db.esigningEnvelope.create({
    data: {
      workspaceId: ws.id,
      createdById: user.id,
      title: "Resolutions",
      status: "COMPLETED",
      completedAt: SIGNED_AT,
      certificateId: "cert-" + doc.id,
      currentArtifactVersion: 1,
    },
  });
  const envelopeDocument = await db.esigningEnvelopeDocument.create({
    data: {
      workspaceId: ws.id,
      envelopeId: envelope.id,
      sourceKind: "GENERATED",
      generatedDocumentId: doc.id,
      fileName: "Resolutions.pdf",
      originalHash: "hash",
      pageCount: 1,
      sortOrder: 0,
      fileSize: PDF_BYTES.length,
    },
  });
  await db.esigningIssuedArtifact.create({
    data: {
      workspaceId: ws.id,
      envelopeId: envelope.id,
      documentId: envelopeDocument.id,
      storedFileId: signedFile.id,
      version: 1,
      kind: "SIGNED_DOCUMENT",
      sha256: "sha",
      byteSize: PDF_BYTES.length,
      rendererVersion: 1,
      sourceDigests: {},
    },
  });
  return { ws, user, ctx, doc, signedFile, envelope };
}

describe("generated documents: viewing never writes", () => {
  afterAll(async () => {
    for (const id of created) await deleteTestWorkspace(db, id);
  });

  it("shows the signed PDF and the envelope's completion time for a finalized document with no PDF of its own", async () => {
    const { ctx, doc, signedFile } = await signedDocument("gd-signed");
    const view = await getGeneratedDocument(ctx, { documentId: doc.id });
    expect(view.document.hasPdf).toBe(true);
    expect(view.document.signedPdf).toBe(true);
    expect(view.document.signedAt?.getTime()).toBe(SIGNED_AT.getTime());
    expect(view.document.signedAt?.getTime()).not.toBe(view.document.updatedAt.getTime());
    const pdf = await readGeneratedPdf(ctx, { documentId: doc.id });
    expect(pdf.name).toBe(signedFile.name);
    expect(Array.from(pdf.bytes)).toEqual(Array.from(PDF_BYTES));
  });

  it("leaves Updated, the revision and the audit log alone through every read path and a same-name rename", async () => {
    const { ctx, doc } = await signedDocument("gd-reads");
    const auditBefore = await db.auditLog.count({ where: { workspaceId: ctx.workspaceId } });
    await getGeneratedDocument(ctx, { documentId: doc.id });
    await getEditableDocument(ctx, { documentId: doc.id });
    await listDocumentEnvelopes(ctx, { documentId: doc.id });
    await listGeneratedDocuments(ctx, { status: "all", q: "" });
    await readGeneratedPdf(ctx, { documentId: doc.id });
    await renameGeneratedDocument(ctx, { documentId: doc.id, title: doc.title });
    await renameGeneratedDocument(ctx, { documentId: doc.id, title: "  " + doc.title + "  " });
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.updatedAt.getTime()).toBe(OLD.getTime());
    expect(after.revision).toBe(doc.revision);
    expect(after.title).toBe(doc.title);
    expect(await db.auditLog.count({ where: { workspaceId: ctx.workspaceId } })).toBe(auditBefore);
  });

  it("keeps Updated when the first Word download stores the Word file", async () => {
    const { ctx, doc } = await signedDocument("gd-docx");
    await readGeneratedDocx(ctx, { documentId: doc.id });
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.docxFileId).not.toBeNull();
    expect(after.updatedAt.getTime()).toBe(OLD.getTime());
  });

  it("still moves Updated when the name really changes", async () => {
    const { ctx, doc } = await signedDocument("gd-rename");
    await renameGeneratedDocument(ctx, { documentId: doc.id, title: "Resolutions_Kopi Lane Holdings_final" });
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.title).toBe("Resolutions_Kopi Lane Holdings_final");
    expect(after.updatedAt.getTime()).toBeGreaterThan(OLD.getTime());
  });

  it("serves the signed copy only to someone who can read e-signing, and the vault copy only to someone who can read the vault", async () => {
    const { ws, user, ctx, doc, signedFile } = await signedDocument("gd-perms");
    const vaultFile = await storeFile(ctx, { name: "Vault copy.pdf", mimeType: "application/pdf", bytes: new Uint8Array([37, 80, 68, 70, 45, 50]) });
    const vault = await db.document.create({
      data: { workspaceId: ws.id, fileId: vaultFile.id, documentType: "OTHER", fileName: "Vault copy.pdf", originalFileName: "Vault copy.pdf", uploadedById: user.id },
    });
    await db.generatedDocument.updateMany({ where: { id: doc.id }, data: { metadata: { vaultDocumentId: vault.id }, updatedAt: OLD } });
    const asRole = async (label: string, grants: [string, PermissionAction][]) => {
      const role = await makeRole(ws.id, grants);
      const member = await makeUser({ name: label });
      await makeMembership(member.id, ws.id, role.id);
      return personCtx(member.id, ws.id, role.id);
    };
    const base: [string, PermissionAction][] = [["generation", "READ"]];
    const full = await asRole("Full reader", [...base, ["esigning", "READ"], ["vault", "READ"]]);
    const noEsigning = await asRole("No e-signing", [...base, ["vault", "READ"]]);
    const noVault = await asRole("No vault", [...base, ["esigning", "READ"]]);
    const neither = await asRole("Neither", base);

    expect((await readGeneratedPdf(full, { documentId: doc.id })).name).toBe(signedFile.name);
    const fromVault = await readGeneratedPdf(noEsigning, { documentId: doc.id });
    expect(fromVault.name).toBe(vaultFile.name);
    const noEsigningView = await getGeneratedDocument(noEsigning, { documentId: doc.id });
    expect(noEsigningView.document.signedPdf).toBe(false);
    expect(noEsigningView.document.signedAt).toBeNull();
    expect((await readGeneratedPdf(noVault, { documentId: doc.id })).name).toBe(signedFile.name);
    const printed = await readGeneratedPdf(neither, { documentId: doc.id });
    expect(printed.name).not.toBe(signedFile.name);
    expect(printed.name).not.toBe(vaultFile.name);
    const neitherView = await getGeneratedDocument(neither, { documentId: doc.id });
    expect(neitherView.document.signedPdf).toBe(false);
    expect(neitherView.document.printedOnDemand).toBe(true);
  }, 30000); // makes a PDF with Chrome, which can take several seconds on a busy or shared machine

  it("refuses to unlock a document that is out for signing, with a plain message, and changes nothing", async () => {
    const { ctx, doc, envelope } = await signedDocument("gd-out");
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "IN_PROGRESS", completedAt: null } });
    await expect(unlockGeneratedDocument(ctx, { documentId: doc.id, reason: "Change the wording" })).rejects.toThrow("This document is out for signing. Void the envelope before unlocking.");
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.status).toBe("FINALIZED");
    expect(after.unfinalizedAt).toBeNull();
    // Once the envelope is no longer out, unlocking is allowed again.
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "VOIDED" } });
    await unlockGeneratedDocument(ctx, { documentId: doc.id, reason: "Change the wording" });
  });

  it("does not show an old signed copy for a newer version when the signers finish after the unlock", async () => {
    const { ctx, doc, envelope } = await signedDocument("gd-late");
    // The old envelope was still out when the document was unlocked and finalised again (as old data could have been).
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "IN_PROGRESS", completedAt: null } });
    await db.generatedDocument.updateMany({ where: { id: doc.id }, data: { unfinalizedAt: new Date(Date.now() + 1000), finalizedAt: new Date(Date.now() + 2000) } });
    await db.esigningEnvelope.update({ where: { id: envelope.id }, data: { status: "COMPLETED", completedAt: new Date(Date.now() + 3600_000) } });
    const view = await getGeneratedDocument(ctx, { documentId: doc.id });
    expect(view.document.signedPdf).toBe(false);
    expect(view.document.signedAt).toBeNull();
  });

  it("hides the document's own signed date without e-signing read, and when it is older than the last unlock", async () => {
    const { ws, ctx, doc } = await signedDocument("gd-own-date");
    await db.esigningEnvelope.deleteMany({ where: { workspaceId: ws.id } });
    await db.generatedDocument.updateMany({ where: { id: doc.id }, data: { signedAt: SIGNED_AT } });
    expect((await getGeneratedDocument(ctx, { documentId: doc.id })).document.signedAt?.getTime()).toBe(SIGNED_AT.getTime());
    const role = await makeRole(ws.id, [["generation", "READ"]]);
    const member = await makeUser({ name: "No e-signing" });
    await makeMembership(member.id, ws.id, role.id);
    const noEsigning = personCtx(member.id, ws.id, role.id);
    expect((await getGeneratedDocument(noEsigning, { documentId: doc.id })).document.signedAt).toBeNull();
    await db.generatedDocument.updateMany({ where: { id: doc.id }, data: { unfinalizedAt: new Date(SIGNED_AT.getTime() + 1000) } });
    expect((await getGeneratedDocument(ctx, { documentId: doc.id })).document.signedAt).toBeNull();
  });

  it("stops using the signed copy once the document is unlocked, edited and finalised again", async () => {
    const grants: [string, PermissionAction][] = [...GRANTS, ["vault", "CREATE"], ["vault", "READ"]];
    const { ctx, doc, signedFile } = await signedDocument("gd-stale", grants);
    const before = await getGeneratedDocument(ctx, { documentId: doc.id });
    expect(before.document.signedPdf).toBe(true);
    await unlockGeneratedDocument(ctx, { documentId: doc.id, reason: "Client changed the wording" });
    const unlocked = await getGeneratedDocument(ctx, { documentId: doc.id });
    expect(unlocked.document.signedPdf).toBe(false);
    expect(unlocked.document.signedAt).toBeNull();
    const draft = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    await updateDocumentContent(ctx, { documentId: doc.id, revision: draft.revision, html: "<p>Kopi Lane Holdings approves the revised accounts.</p>" });
    await finaliseGeneratedDocument(ctx, { documentId: doc.id });
    const after = await getGeneratedDocument(ctx, { documentId: doc.id });
    expect(after.document.status).toBe("FINALIZED");
    expect(after.document.signedPdf).toBe(false);
    expect(after.document.signedAt).toBeNull();
    const pdf = await readGeneratedPdf(ctx, { documentId: doc.id });
    expect(pdf.name).not.toBe(signedFile.name);
  });
});
