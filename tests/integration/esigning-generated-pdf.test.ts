import "./load-test-env";
import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { readStoredFile } from "@/lib/storage/read-file";
import { storeFile } from "@/lib/storage/store-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { resolveGeneratedSource } from "@/server/esigning/resolve-generated-source";
import { ensureGeneratedPdf } from "@/server/generation/ensure-generated-pdf";
import { wrapDocumentHtml } from "@/server/generation/wrap-document-html";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// Each print returns different bytes, so a second print would show up as a different fingerprint.
const mocks = vi.hoisted(() => ({ ctx: null as unknown, prints: 0 }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/pdf/html-to-pdf", async () => {
  const { makePdfBytes: bytesOf } = await import("./helpers/make-pdf-bytes");
  return {
    htmlToPdf: vi.fn(async () => {
      mocks.prints += 1;
      return bytesOf(["Printed copy " + mocks.prints]);
    }),
  };
});

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

// A finalised generated document with no stored PDF, as an imported row can be.
async function makeFinalisedDocument(title: string, content: string, pdfFileId: string | null = null) {
  return db.generatedDocument.create({
    data: {
      workspaceId: staff.workspaceId,
      title,
      content,
      status: "FINALIZED",
      finalizedAt: new Date("2026-12-01T00:00:00Z"),
      useLetterhead: false,
      companyId: staff.company.id,
      pdfFileId,
      createdById: staff.userId,
    },
  });
}

async function makeDraftEnvelope(title: string): Promise<string> {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title, companyId: staff.company.id });
  return envelopeId;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("esign-generated-pdf", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["esigning", "UPDATE"],
    ["generation", "READ"],
    ["vault", "READ"],
  ]);
  mocks.ctx = staff.ctx;
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
});

describe("a generated document without a stored PDF", () => {
  it("is printed, stored and audited when added, and its fingerprint is the stored file's", async () => {
    const doc = await makeFinalisedDocument("Board minutes", wrapDocumentHtml("<p>Kopi Lane Holdings approves the minutes.</p>"));
    const before = mocks.prints;
    const envelopeId = await makeDraftEnvelope("Minutes one");
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: doc.id } });

    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(stored.pdfFileId).not.toBeNull();
    const file = await readStoredFile(staff.ctx, stored.pdfFileId!);
    const row = await db.esigningEnvelopeDocument.findUniqueOrThrow({ where: { id: added.envelopeDocumentId } });
    expect(row.originalHash).toBe(sha256(file.bytes));
    expect(mocks.prints).toBe(before + 1);
    const audits = await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "GENERATED_PDF_STORED", resourceId: doc.id } });
    expect(audits).toBe(1);
  });

  it("keeps the same fingerprint when added to a second envelope after the first was closed, without printing again", async () => {
    const doc = await makeFinalisedDocument("Shared minutes", wrapDocumentHtml("<p>Kopi Lane Holdings shares the minutes.</p>"));
    const first = await addEnvelopeDocument(staff.ctx, {
      envelopeId: await makeDraftEnvelope("Minutes first"),
      source: { kind: "GENERATED", generatedDocumentId: doc.id },
    });
    const printsAfterFirst = mocks.prints;
    await db.esigningEnvelope.updateMany({ where: { workspaceId: staff.workspaceId, title: "Minutes first" }, data: { status: "VOIDED" } });
    const second = await addEnvelopeDocument(staff.ctx, {
      envelopeId: await makeDraftEnvelope("Minutes second"),
      source: { kind: "GENERATED", generatedDocumentId: doc.id },
    });
    const hashes = await db.esigningEnvelopeDocument.findMany({
      where: { id: { in: [first.envelopeDocumentId, second.envelopeDocumentId] } },
      select: { originalHash: true },
    });
    expect(hashes[0].originalHash).toBe(hashes[1].originalHash);
    expect(mocks.prints).toBe(printsAfterFirst);
  });

  it("is not reported as changed when its voided envelope is copied", async () => {
    const doc = await makeFinalisedDocument("Copied minutes", wrapDocumentHtml("<p>Kopi Lane Holdings copies the minutes.</p>"));
    const envelopeId = await makeDraftEnvelope("Minutes voided");
    const added = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: doc.id } });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    const printsBefore = mocks.prints;
    const copy = await copyEnvelopeAsDraft(staff.ctx, { envelopeId });
    const copied = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { envelopeId: copy.envelopeId } });
    const original = await db.esigningEnvelopeDocument.findUniqueOrThrow({ where: { id: added.envelopeDocumentId } });
    expect(copied.originalHash).toBe(original.originalHash);
    expect(mocks.prints).toBe(printsBefore);
  });

  it("refuses an empty document in plain words, storing nothing and adding no document row", async () => {
    const doc = await makeFinalisedDocument("Blank page", "<p></p>");
    const envelopeId = await makeDraftEnvelope("Blank envelope");
    const printsBefore = mocks.prints;
    await expect(
      addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "GENERATED", generatedDocumentId: doc.id } }),
    ).rejects.toThrow("This document is empty, so there is nothing to sign.");
    const stored = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(stored.pdfFileId).toBeNull();
    expect(mocks.prints).toBe(printsBefore);
    expect(await db.esigningEnvelopeDocument.count({ where: { envelopeId } })).toBe(0);
  });

  it("says to finalise a draft, and prints nothing", async () => {
    const draft = await db.generatedDocument.create({
      data: {
        workspaceId: staff.workspaceId,
        title: "Unfinished minutes",
        content: wrapDocumentHtml("<p>Still being written.</p>"),
        status: "DRAFT",
        companyId: staff.company.id,
        createdById: staff.userId,
      },
    });
    const printsBefore = mocks.prints;
    await expect(
      addEnvelopeDocument(staff.ctx, { envelopeId: await makeDraftEnvelope("Draft envelope"), source: { kind: "GENERATED", generatedDocumentId: draft.id } }),
    ).rejects.toThrow("Finalise this document before sending it for signing.");
    expect(mocks.prints).toBe(printsBefore);
  });

  it("is refused without generation read, and nothing is printed", async () => {
    const doc = await makeFinalisedDocument("Restricted minutes", wrapDocumentHtml("<p>Restricted.</p>"));
    const role = await makeRole(staff.workspaceId, [
      ["esigning", "CREATE"],
      ["esigning", "READ"],
      ["esigning", "UPDATE"],
    ]);
    const user = await makeUser({ name: "No Generation" });
    await makeMembership(user.id, staff.workspaceId, role.id);
    const printsBefore = mocks.prints;
    await expect(
      addEnvelopeDocument(personCtx(user.id, staff.workspaceId, role.id), {
        envelopeId: await makeDraftEnvelope("Restricted envelope"),
        source: { kind: "GENERATED", generatedDocumentId: doc.id },
      }),
    ).rejects.toThrow("You do not have permission to read generation.");
    expect(mocks.prints).toBe(printsBefore);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).pdfFileId).toBeNull();
  });

  it("gives an agent the no-PDF refusal and stores nothing", async () => {
    const doc = await makeFinalisedDocument("Agent minutes", wrapDocumentHtml("<p>For an agent.</p>"));
    const agentCtx = { ...staff.ctx, actor: "agent" as const, userId: null };
    await ensureGeneratedPdf(agentCtx, doc.id);
    expect((await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } })).pdfFileId).toBeNull();
    await expect(resolveGeneratedSource(agentCtx, doc.id)).rejects.toThrow("This document has no PDF yet");
  });

  it("copies a filed vault PDF to a file of its own, not the vault's file", async () => {
    const bytes = await makePdfBytes(["Filed in the vault"]);
    const vaultFile = await storeFile(staff.ctx, { name: "Filed.pdf", mimeType: "application/pdf", bytes });
    const vault = await db.document.create({
      data: {
        workspaceId: staff.workspaceId,
        companyId: staff.company.id,
        fileId: vaultFile.id,
        documentType: "OTHER",
        fileName: "Filed.pdf",
        originalFileName: "Filed.pdf",
      },
    });
    const doc = await makeFinalisedDocument("Filed minutes", wrapDocumentHtml("<p>Filed.</p>"), null);
    await db.generatedDocument.update({ where: { id: doc.id }, data: { metadata: { vaultDocumentId: vault.id } } });
    const printsBefore = mocks.prints;
    await ensureGeneratedPdf(staff.ctx, doc.id);
    const after = await db.generatedDocument.findUniqueOrThrow({ where: { id: doc.id } });
    expect(after.pdfFileId).not.toBeNull();
    expect(after.pdfFileId).not.toBe(vaultFile.id);
    const copied = await readStoredFile(staff.ctx, after.pdfFileId!);
    expect(sha256(copied.bytes)).toBe(sha256(bytes));
    expect(mocks.prints).toBe(printsBefore);
  });
});
