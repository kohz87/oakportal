import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import type { PreparedAgentEnvelope } from "@/server/esigning/prepare-agent-envelope";
import { runAct } from "@/server/mcp/act/run-act";
import { prepareEnvelopeTool } from "@/server/mcp/tools/prepare-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const GRANTS: [string, PermissionAction][] = [
  ...SIGNING_GRANTS,
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["generation", "READ"],
  ["contacts", "READ"],
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let storageDir: string;

beforeAll(async () => {
  // Mail goes to the outbox in tests, never to a real server.
  process.env.MAIL_MODE = "outbox";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-prepare-envelope-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("prepare-envelope", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

// A contact on file. With an email, the address is stored as the company's contact detail.
async function person(name: string, email: string | null, companyId = staff.company.id, linked = true) {
  const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: name, contactType: "INDIVIDUAL" } });
  if (linked) {
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId, contactId: contact.id, relationship: "Director" } });
  }
  if (email) {
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  }
  return contact.id;
}

// A vault PDF of a company, made up for the test.
async function vaultDoc(companyId: string, name: string, mimeType = "application/pdf") {
  const stored = await storeFile(staff.ctx, { name, mimeType, bytes: await makePdfBytes(["Made-up share transfer text"]) });
  const doc = await db.document.create({
    data: {
      workspaceId: staff.workspaceId,
      companyId,
      fileId: stored.id,
      category: "CONTRACTS",
      documentType: "Share transfer",
      fileName: name,
      originalFileName: name,
      uploadedById: staff.userId,
    },
  });
  return doc.id;
}

async function generatedDraft(companyId: string, status: "DRAFT" | "FINALIZED" = "DRAFT") {
  const doc = await db.generatedDocument.create({
    data: { workspaceId: staff.workspaceId, companyId, title: "Engagement letter", content: "Made-up letter text", createdById: staff.userId, status },
  });
  return doc.id;
}

// The tool as the MCP runner calls it: an act tool gets its own agentAct, so the person-only guards see the tool's name.
function prepare(args: Record<string, unknown>, token = "token-prepare") {
  return runAct(agent, prepareEnvelopeTool, args, token) as Promise<PreparedAgentEnvelope>;
}

function envelopeCount() {
  return db.esigningEnvelope.count({ where: { workspaceId: staff.workspaceId } });
}

describe("prepare_envelope", () => {
  it("starts a draft with the documents and the contact's own email, and sends nothing", async () => {
    const docId = await vaultDoc(staff.company.id, "Share transfer.pdf");
    const contactId = await person("Mei Ling Tan", "mei.ling@kopi.example");
    const out = await prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] });
    expect(out.status).toBe("DRAFT");
    expect(out.title).toBe("Share transfer");
    expect(out.sendProblems).toEqual([]);
    expect(out.signers).toEqual([{ contactId, name: "Mei Ling Tan" }]);

    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: out.envelopeId } });
    expect(envelope.status).toBe("DRAFT");
    expect(envelope.deliveryMethod).toBe("EMAIL");
    expect(envelope.signingOrder).toBe("PARALLEL");
    const recipients = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: out.envelopeId } });
    expect(recipients.map((row) => row.email)).toEqual(["mei.ling@kopi.example"]);
    const fields = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId: out.envelopeId } });
    expect(fields.map((field) => field.type).sort()).toEqual(["DATE_SIGNED", "SIGNATURE"]);
    expect(await db.esigningEmailDelivery.count({ where: { envelopeId: out.envelopeId } })).toBe(0);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId: out.envelopeId, action: "SENT" } })).toBe(0);
  });

  // The agent names no documents per signer, so nobody is kept from a document: every signer signs each one. The draft
  // takes the wizard's defaults: no expiry and no one-time code.
  it("gives every signer a signature on every document, with no expiry and no one-time code", async () => {
    const documents = [
      { kind: "vault", id: await vaultDoc(staff.company.id, "Lease.pdf") },
      { kind: "vault", id: await vaultDoc(staff.company.id, "Annex.pdf") },
    ];
    const signerContactIds = [await person("Ho Mei Fen", "mei.fen@kopi.example"), await person("Yeo Kian Boon", "kian.boon@kopi.example")];
    const out = await prepare({ companyId: staff.company.id, documents, signerContactIds }, "token-every-document");
    const signatures = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId: out.envelopeId, type: "SIGNATURE" } });
    expect(new Set(signatures.map((field) => field.recipientId + "|" + field.documentId)).size).toBe(4);
    expect(await db.esigningRecipientDocument.count({ where: { envelopeId: out.envelopeId } })).toBe(4);
    const envelope = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: out.envelopeId } });
    expect([envelope.expiryDays, envelope.expiresAt, envelope.expiryWarningDays]).toEqual([null, null, null]);
    const recipients = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: out.envelopeId, type: "SIGNER" } });
    expect(recipients.map((row) => row.requiresAccessCode)).toEqual([false, false]);
  });

  it("replays the same envelope for a repeated idempotency key", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Replay.pdf");
    const contactId = await person("Ah Kow Lim", "ah.kow@kopi.example");
    const args = { companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId], idempotencyKey: "prepare-replay-0001" };
    const first = await prepare(args, "token-replay");
    const second = await prepare(args, "token-replay");
    expect(second.envelopeId).toBe(first.envelopeId);
    expect(await envelopeCount()).toBe(before + 1);
  });

  it("takes no email or address from the agent", () => {
    expect(Object.keys(prepareEnvelopeTool.inputShape).filter((key) => /email|address/i.test(key))).toEqual([]);
  });

  it("refuses a contact with no link to this company, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Unlinked.pdf");
    const contactId = await person("Priya Raman", "priya@kopi.example", staff.company.id, false);
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a contact with no email on file, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "No email.pdf");
    const contactId = await person("Tan Boon Heng", null);
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a contact who is linked to another company, and creates nothing", async () => {
    const before = await envelopeCount();
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201899999Z", name: "Teh Kopi Trading Pte. Ltd." } });
    const docId = await vaultDoc(staff.company.id, "Other company contact.pdf");
    const contactId = await person("Lim Siew Hoon", "siew.hoon@kopi.example", other.id);
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses two contacts who share one email address, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Shared email.pdf");
    const first = await person("Goh Keng Seng", "shared@kopi.example");
    const second = await person("Goh Kok Wee", "shared@kopi.example");
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [first, second] })).rejects.toThrow(
      "share one email address",
    );
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses another company's vault document, and creates nothing", async () => {
    const before = await envelopeCount();
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201877777Y", name: "Ong Bakery Pte. Ltd." } });
    const docId = await vaultDoc(other.id, "Bakery.pdf");
    const contactId = await person("Ng Hui Ling", "hui.ling@kopi.example");
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a generated document that is still a draft, with the finalise message", async () => {
    const before = await envelopeCount();
    const docId = await generatedDraft(staff.company.id);
    const contactId = await person("Chua Mei Qi", "mei.qi@kopi.example");
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "generated", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "generated", id: docId }], signerContactIds: [contactId] })).rejects.toThrow(
      "A person must finalise it before it can be sent for signing.",
    );
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a contact whose company link was deleted, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Deleted link.pdf");
    const contactId = await person("Foo Jia Hui", "jia.hui@kopi.example");
    await db.companyContact.updateMany({ where: { contactId }, data: { deletedAt: new Date() } });
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses an inactive contact and a deleted contact, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Inactive contact.pdf");
    const inactive = await person("Seah Wen Ting", "wen.ting@kopi.example");
    await db.contact.update({ where: { id: inactive }, data: { isActive: false } });
    const deleted = await person("Yeo Zhi Hao", "zhi.hao@kopi.example");
    await db.contact.update({ where: { id: deleted }, data: { deletedAt: new Date() } });
    for (const contactId of [inactive, deleted]) {
      await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(
        ValidationError,
      );
    }
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses another company's finalised generated document, and creates nothing", async () => {
    const before = await envelopeCount();
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201866666X", name: "Ho Noodle House Pte. Ltd." } });
    const docId = await generatedDraft(other.id, "FINALIZED");
    const contactId = await person("Lai Pei Shan", "pei.shan@kopi.example");
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "generated", id: docId }], signerContactIds: [contactId] })).rejects.toBeInstanceOf(
      ValidationError,
    );
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a vault document that is not a PDF before any draft is created", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Notes.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    const contactId = await person("Sim Yi Xuan", "yi.xuan@kopi.example");
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId] })).rejects.toThrow("not a PDF");
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses more than 10 signers and more than 10 documents, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Maximums.pdf");
    const contactId = await person("Pang Li Ying", "li.ying@kopi.example");
    const manyContacts = Array.from({ length: 11 }, (_, i) => contactId + i);
    await expect(prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: manyContacts })).rejects.toThrow();
    const manyDocs = Array.from({ length: 11 }, (_, i) => ({ kind: "vault", id: docId + i }));
    await expect(prepare({ companyId: staff.company.id, documents: manyDocs, signerContactIds: [contactId] })).rejects.toThrow();
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a title that carries an ID number, and creates nothing", async () => {
    const before = await envelopeCount();
    const docId = await vaultDoc(staff.company.id, "Title check.pdf");
    const contactId = await person("Wong Kai Yin", "kai.yin@kopi.example");
    await expect(
      prepare({ companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contactId], title: "Consent for S1234567D" }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await envelopeCount()).toBe(before);
  });
});
