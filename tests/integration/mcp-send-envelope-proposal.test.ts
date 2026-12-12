import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError, ValidationError } from "@/lib/errors";
import { storeFile } from "@/lib/storage/store-file";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import type { PreparedAgentEnvelope } from "@/server/esigning/prepare-agent-envelope";
import { applySendEnvelope } from "@/server/intake/appliers/apply-send-envelope";
import { ENVELOPE_SENT_ACTION } from "@/server/intake/appliers/onboarding-field-keys";
import { runAct } from "@/server/mcp/act/run-act";
import { prepareEnvelopeTool } from "@/server/mcp/tools/prepare-envelope";
import { sendEnvelopeProposalTool } from "@/server/mcp/tools/send-envelope-proposal";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const GRANTS: [string, PermissionAction][] = [
  ...SIGNING_GRANTS,
  ["vault", "CREATE"],
  ["vault", "READ"],
  ["generation", "READ"],
  ["contacts", "READ"],
  ["intake", "APPROVE"],
];

let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let agent: Ctx;
let approver: Ctx;
let storageDir: string;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-send-envelope-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("send-envelope", GRANTS);
  agent = { ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Score" };
  // An approver who holds intake approval but not e-signing update: it must be refused.
  const role = await makeRole(staff.workspaceId, [["intake", "APPROVE"]]);
  const user = await makeUser({ name: "Daniel Ong" });
  await makeMembership(user.id, staff.workspaceId, role.id);
  approver = personCtx(user.id, staff.workspaceId, role.id);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

async function vaultDoc(name: string) {
  const stored = await storeFile(staff.ctx, { name, mimeType: "application/pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) });
  const doc = await db.document.create({
    data: {
      workspaceId: staff.workspaceId,
      companyId: staff.company.id,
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

// A ready draft prepared by the agent, with one made-up signer.
async function readyDraft(email = "mei.ling@kopi.example") {
  const docId = await vaultDoc("Share transfer.pdf");
  const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", contactType: "INDIVIDUAL" } });
  await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
  await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: email, isPrimary: true } });
  const out = (await runAct(
    agent,
    prepareEnvelopeTool,
    { companyId: staff.company.id, documents: [{ kind: "vault", id: docId }], signerContactIds: [contact.id] },
    "token-draft",
  )) as PreparedAgentEnvelope;
  return out.envelopeId;
}

// Proposes the send through the tool, then reads back the proposal and its fields as the intake apply does.
async function proposalFor(envelopeId: string) {
  const out = (await sendEnvelopeProposalTool.run(agent, { envelopeId })) as { proposalId: string };
  const proposal = await db.proposal.findUniqueOrThrow({ where: { id: out.proposalId } });
  const fields = await db.proposalField.findMany({ where: { proposalId: proposal.id } });
  return { proposal, fields };
}

describe("send_envelope_proposal", () => {
  it("refuses a draft that is not ready to send", async () => {
    const envelopeId = (await createEnvelopeDraft(staff.ctx, { title: "Empty draft", companyId: staff.company.id })).envelopeId;
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { deliveryMethod: "EMAIL" } });
    await expect(sendEnvelopeProposalTool.run(agent, { envelopeId })).rejects.toBeInstanceOf(ValidationError);
  });

  it("proposes the send and does not send it", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    expect(proposal.status).toBe("PENDING");
    expect(proposal.sourceKind).toBe("AGENT");
    expect(proposal.resource).toBe("esigning");
    const changes = proposal.changes as Record<string, unknown>;
    expect(changes.op).toBe("sendEnvelope");
    expect(typeof changes.digest).toBe("string");
    expect(fields).toHaveLength(1);
    expect(fields[0]?.label).toBe("Send Share transfer by email to 1 signer");
    // Names only: the address stays out of the proposal fields.
    expect(fields[0]?.incomingValue).toBe("Send to 1 signer: Mei Ling Tan");
    expect(JSON.stringify(fields)).not.toContain("kopi.example");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses a second pending send for the same envelope", async () => {
    const envelopeId = await readyDraft();
    await proposalFor(envelopeId);
    await expect(sendEnvelopeProposalTool.run(agent, { envelopeId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("sends once the approver accepts, and a repeat apply does nothing", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await applySendEnvelope(staff.ctx, proposal, fields);
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("SENT");
    const sentEvents = await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "SENT" } });
    expect(sentEvents).toBeGreaterThan(0);
    const marker = await db.auditLog.findFirstOrThrow({ where: { proposalId: proposal.id, action: ENVELOPE_SENT_ACTION } });
    // Mail is off in this test: the approved send says that no email left, not only that none failed.
    expect(marker.after).toEqual({ emailFailed: 0, notEmailed: 1 });
    expect(marker.summary).toContain("no email was sent");
    await applySendEnvelope(staff.ctx, proposal, fields);
    expect(await db.auditLog.count({ where: { proposalId: proposal.id, action: ENVELOPE_SENT_ACTION } })).toBe(1);
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "SENT" } })).toBe(sentEvents);
  });

  it("refuses an approved send when a document was added after the proposal", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await addEnvelopeDocument(staff.ctx, {
      envelopeId,
      source: { kind: "UPLOAD", file: { name: "Added.pdf", bytes: await makePdfBytes(["Made-up extra page"]) } },
      visibility: "EVERYONE",
    });
    await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow("changed since the proposal");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "SENT" } })).toBe(0);
  });

  it("refuses an approved send when the delivery settings changed after the proposal", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await setEnvelopeDelivery(staff.ctx, {
      envelopeId,
      deliveryMethod: "EMAIL",
      emailSubject: "Please sign the share transfer",
      expiresAt: null,
      remindersEnabled: false,
      notifySignersOnCompletion: true,
      copyCcOnCompletion: true,
      attachCertificate: true,
      saveToSharePoint: false,
    });
    await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow("changed since the proposal");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses an approved send when a signer's email changed after the proposal", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await db.esigningEnvelopeRecipient.updateMany({ where: { envelopeId }, data: { email: "someone.else@kopi.example" } });
    await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow("changed since the proposal");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses an approved send when a field moved after the proposal", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    const [doc] = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } });
    const [signer] = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId, removedAt: null } });
    await setEnvelopeFields(staff.ctx, {
      envelopeId,
      fields: [{ envelopeDocumentId: doc!.id, recipientId: signer!.id, page: 1, x: 0.5, y: 0.5, width: 0.3, height: 0.05, type: "SIGNATURE" }],
    });
    await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow("changed since the proposal");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses an approved send when the signing order changed after the proposal", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { signingOrder: "SEQUENTIAL" } });
    await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow("changed since the proposal");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses when the item was re-linked to another company, and sends nothing", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    const other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "201855555W", name: "Tan Kopi Supplies Pte. Ltd." } });
    await db.proposal.update({ where: { id: proposal.id }, data: { companyId: other.id } });
    const relinked = await db.proposal.findUniqueOrThrow({ where: { id: proposal.id } });
    await expect(applySendEnvelope(staff.ctx, relinked, fields)).rejects.toThrow("This item is linked to another company. Propose it again.");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("refuses to propose a send for a share-link envelope", async () => {
    const envelopeId = await readyDraft();
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { deliveryMethod: "SHARE_LINK" } });
    await expect(sendEnvelopeProposalTool.run(agent, { envelopeId })).rejects.toThrow("This envelope uses a manual link; a person sends it from the envelope page.");
  });

  it("refuses an approver who may not update e-signing, and sends nothing", async () => {
    const envelopeId = await readyDraft();
    const { proposal, fields } = await proposalFor(envelopeId);
    await expect(applySendEnvelope(approver, proposal, fields)).rejects.toBeInstanceOf(PermissionError);
    await expect(applySendEnvelope(approver, proposal, fields)).rejects.toThrow("Approving this needs");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
  });

  it("says the date has passed when an older draft's fixed date lapses before approval, or before proposing", async () => {
    const envelopeId = await readyDraft();
    // A draft from before expiry was counted from sending: a fixed date and no number of days.
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiryDays: null, expiresAt } });
    const { proposal, fields } = await proposalFor(envelopeId);
    const late = await readyDraft();
    await db.esigningEnvelope.update({ where: { id: late }, data: { expiryDays: null, expiresAt } });
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(expiresAt.getTime() + 60_000);
      await expect(applySendEnvelope(staff.ctx, proposal, fields)).rejects.toThrow(/has passed/);
      await expect(sendEnvelopeProposalTool.run(agent, { envelopeId: late })).rejects.toThrow(/has passed/);
    } finally {
      vi.useRealTimers();
    }
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).status).toBe("DRAFT");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "SENT" } })).toBe(0);
  });
});
