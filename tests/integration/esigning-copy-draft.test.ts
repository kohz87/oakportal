import "./load-test-env";
import { createHash, randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { copyEnvelopeAction } from "@/app/(staff)/documents/esigning/[id]/actions/copy-envelope-action";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { storeFile } from "@/lib/storage/store-file";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { loadEnvelopeView } from "@/app/(staff)/documents/esigning/new/_data/load-envelope-view";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import { toWizardState } from "@/app/(staff)/documents/esigning/new/_lib/to-wizard-state";
import { db } from "@/lib/db/client";
import { ConflictError, PermissionError } from "@/lib/errors";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { copyEnvelopeAsDraft } from "@/server/esigning/copy-envelope-as-draft";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelopeClosure } from "@/server/esigning/get-envelope-closure";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const mocks = vi.hoisted(() => ({ ctx: null as unknown }));
vi.mock("@/lib/auth/require-ctx", () => ({ requireCtx: async () => mocks.ctx }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const DAY_MS = 24 * 60 * 60 * 1000;
const PAST = new Date("2026-12-01T00:00:00Z");
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let readerCtx: ReturnType<typeof personCtx>;
let voidedId: string;
let voidedDocumentId: string;

async function onePagePdf(): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  return pdf.save();
}

// A draft with one uploaded document and two sequential signers, as the wizard leaves it before sending.
async function makeEnvelope(title: string): Promise<{ envelopeId: string; envelopeDocumentId: string }> {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title, companyId: staff.company.id });
  const added = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Resolution.pdf", bytes: await onePagePdf() } },
  });
  await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "SEQUENTIAL",
    recipients: [
      { name: "Mei Ling Tan", email: "mei.ling@kopi.example", role: "Director", type: "SIGNER", documentIds: [added.envelopeDocumentId] },
      { name: "Ravi Kumar", email: "ravi.kumar@kopi.example", role: "Director", type: "SIGNER", documentIds: [added.envelopeDocumentId] },
    ],
  });
  return { envelopeId, envelopeDocumentId: added.envelopeDocumentId };
}

async function setState(envelopeId: string, data: Record<string, unknown>): Promise<void> {
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data });
}

async function envelopeCount(): Promise<number> {
  return db.esigningEnvelope.count({ where: { workspaceId: staff.workspaceId } });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("esign-copy", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["esigning", "UPDATE"],
    ["generation", "READ"],
    ["vault", "READ"],
  ]);
  const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
  const reader = await makeUser({ name: "Read Only" });
  await makeMembership(reader.id, staff.workspaceId, role.id);
  readerCtx = personCtx(reader.id, staff.workspaceId, role.id);

  const made = await makeEnvelope("Board resolution pack");
  voidedId = made.envelopeId;
  voidedDocumentId = made.envelopeDocumentId;
  const [first] = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: voidedId }, orderBy: { createdAt: "asc" } });
  await db.esigningEnvelopeRecipient.update({
    where: { id: first!.id },
    data: { status: "SIGNED", signedAt: new Date(), accessTokenHash: "a".repeat(64), accessTokenEncrypted: "encrypted-link" },
  });
  const field = await db.esigningDocumentFieldDefinition.create({
    data: {
      workspaceId: staff.workspaceId,
      envelopeId: voidedId,
      documentId: voidedDocumentId,
      recipientId: first!.id,
      type: "SIGNATURE",
      pageNumber: 1,
      xPercent: 0.1,
      yPercent: 0.8,
      widthPercent: 0.3,
      heightPercent: 0.05,
      sortOrder: 0,
      label: "Signature",
    },
  });
  await db.esigningDocumentFieldValue.create({
    data: { workspaceId: staff.workspaceId, fieldDefinitionId: field.id, recipientId: first!.id, value: "Mei Ling Tan", filledAt: new Date() },
  });
  await db.esigningEnvelopeEvent.create({ data: { workspaceId: staff.workspaceId, envelopeId: voidedId, action: "SENT", createdAt: new Date(Date.now() - 2 * DAY_MS) } });
  await db.esigningEnvelopeEvent.create({
    data: { workspaceId: staff.workspaceId, envelopeId: voidedId, action: "VOIDED", actorUserId: staff.userId, metadata: { change: "voided" } },
  });
  await setState(voidedId, { status: "VOIDED", voidedAt: new Date(), voidReason: "Wrong client", deliveryMethod: "EMAIL" });
});

afterAll(async () => {
  if (staff) await deleteTestWorkspace(db, staff.workspaceId);
});

describe("copy as new draft", () => {
  it("copies the title, company, documents, signers, fields and delivery into a new draft and leaves the old envelope alone", async () => {
    const before = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: voidedId } });
    const oldDocument = await db.esigningEnvelopeDocument.findUniqueOrThrow({ where: { id: voidedDocumentId } });
    const { envelopeId } = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: voidedId });
    expect(envelopeId).not.toBe(voidedId);
    const copy = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } });
    expect(copy).toMatchObject({
      status: "DRAFT",
      title: before.title,
      companyId: before.companyId,
      signingOrder: "SEQUENTIAL",
      deliveryMethod: "EMAIL",
    });
    expect(copy.certificateId).not.toBe(before.certificateId);

    const documents = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId } });
    expect(documents.map((document) => document.fileName)).toEqual(["Resolution.pdf"]);
    expect(documents[0]!.storedFileId).not.toBeNull();
    expect(documents[0]!.storedFileId).not.toBe(oldDocument.storedFileId);

    const signers = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId }, orderBy: { createdAt: "asc" } });
    expect(signers.map((signer) => signer.name)).toEqual(["Mei Ling Tan", "Ravi Kumar"]);
    expect(signers.every((signer) => signer.status === "QUEUED" && signer.accessTokenHash === null && signer.accessTokenEncrypted === null)).toBe(true);

    const fields = await db.esigningDocumentFieldDefinition.findMany({ where: { envelopeId } });
    expect(fields).toHaveLength(1);
    expect(fields[0]).toMatchObject({ type: "SIGNATURE", xPercent: 0.1, yPercent: 0.8 });
    const values = await db.esigningDocumentFieldValue.count({ where: { recipientId: { in: signers.map((signer) => signer.id) } } });
    expect(values).toBe(0);

    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId } });
    expect(events.map((event) => event.action)).toEqual(["CREATED"]);
    const audits = await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_ENVELOPE_COPIED", resourceId: envelopeId } });
    expect(audits).toBe(1);

    // The wizard opens the copy for review with what was copied.
    const wizard = toWizardState(await loadEnvelopeView(staff.ctx, envelopeId));
    expect(wizard).toMatchObject({ envelopeId, title: before.title, order: "Sequential" });
    expect([wizard.documents.length, wizard.signers.length, wizard.fields.length]).toEqual([1, 2, 1]);
    expect(wizard.delivery.method).toBe("email");

    const after = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: voidedId } });
    expect(after.status).toBe("VOIDED");
  });

  it("keeps the old expiry in days, or uses the wizard default (never) when the old envelope had only a date", async () => {
    expect(initialWizardState(null, null).delivery.expiryDays).toBe(0);

    const dated = await makeEnvelope("Dated pack");
    await setState(dated.envelopeId, { status: "VOIDED", voidedAt: new Date(), expiresAt: PAST, expiryDays: null, expiryWarningDays: 2 });
    const fromDate = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: dated.envelopeId });
    const datedCopy = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: fromDate.envelopeId } });
    expect(datedCopy.expiryDays).toBeNull();
    expect(datedCopy.expiresAt).toBeNull();
    // Nothing to remind before without an expiry.
    expect(datedCopy.expiryWarningDays).toBeNull();
    const wizardDays = async (id: string) => toWizardState(await loadEnvelopeView(staff.ctx, id)).delivery.expiryDays;
    expect(await wizardDays(fromDate.envelopeId)).toBe(0);

    const days = await makeEnvelope("Days pack");
    await setState(days.envelopeId, { status: "VOIDED", voidedAt: new Date(), expiryDays: 7, expiresAt: PAST });
    const fromDays = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: days.envelopeId });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: fromDays.envelopeId } })).expiryDays).toBe(7);
    expect(await wizardDays(fromDays.envelopeId)).toBe(7);

    const none = await makeEnvelope("No expiry pack");
    await setState(none.envelopeId, { status: "VOIDED", voidedAt: new Date(), expiryDays: null, expiresAt: null });
    const fromNone = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: none.envelopeId });
    const noneCopy = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: fromNone.envelopeId } });
    expect(noneCopy.expiryDays).toBeNull();
    expect(noneCopy.expiresAt).toBeNull();
    expect(await wizardDays(fromNone.envelopeId)).toBe(0);
  });

  it("refuses a person who can read but not create envelopes, and creates nothing", async () => {
    const before = await envelopeCount();
    await expect(copyEnvelopeAsDraft(readerCtx, { envelopeId: voidedId })).rejects.toBeInstanceOf(PermissionError);
    expect(await envelopeCount()).toBe(before);
  });

  it("refuses a sent envelope and a draft", async () => {
    const sent = await makeEnvelope("Sent pack");
    await setState(sent.envelopeId, { status: "SENT" });
    await expect(copyEnvelopeAsDraft(staff.ctx, { envelopeId: sent.envelopeId })).rejects.toThrow("Only a completed, voided, declined or expired envelope can be copied.");
    const draft = await makeEnvelope("Draft pack");
    await expect(copyEnvelopeAsDraft(staff.ctx, { envelopeId: draft.envelopeId })).rejects.toBeInstanceOf(ConflictError);
  });

  it("reports a source document whose file has changed, and creates nothing", async () => {
    const changed = await makeEnvelope("Changed pack");
    await setState(changed.envelopeId, { status: "VOIDED", voidedAt: new Date() });
    await db.esigningEnvelopeDocument.update({ where: { id: changed.envelopeDocumentId }, data: { originalHash: "0".repeat(64) } });
    const before = await envelopeCount();
    await expect(copyEnvelopeAsDraft(staff.ctx, { envelopeId: changed.envelopeId })).rejects.toThrow("has changed");
    expect(await envelopeCount()).toBe(before);
  });

  it("reports a vault document that is gone, and creates nothing", async () => {
    const file = await db.storedFile.create({
      data: { workspaceId: staff.workspaceId, storageKey: "test/" + randomBytes(6).toString("hex"), name: "x.pdf", mimeType: "application/pdf", sizeBytes: 10, sha256: randomBytes(32).toString("hex") },
    });
    const vault = await db.document.create({
      data: { workspaceId: staff.workspaceId, fileId: file.id, fileName: "Resolution vault.pdf", originalFileName: "resolution.pdf", documentType: "Other", deletedAt: new Date() },
    });
    const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Vault pack" });
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: staff.workspaceId,
        envelopeId,
        sourceKind: "VAULT",
        vaultDocumentId: vault.id,
        fileName: "Resolution vault.pdf",
        originalHash: "0".repeat(64),
        pageCount: 1,
        sortOrder: 0,
        fileSize: 10,
      },
    });
    await setState(envelopeId, { status: "VOIDED", voidedAt: new Date() });
    const before = await envelopeCount();
    await expect(copyEnvelopeAsDraft(staff.ctx, { envelopeId })).rejects.toThrow("is no longer available");
    expect(await envelopeCount()).toBe(before);
  });
});

describe("copying other closed envelopes", () => {
  it("copies a completed one, changing nothing in the old envelope", async () => {
    const done = await makeEnvelope("Completed pack");
    await setState(done.envelopeId, { status: "COMPLETED", completedAt: new Date() });
    const before = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: done.envelopeId } });
    const { envelopeId } = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: done.envelopeId });
    expect(await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).toMatchObject({ status: "DRAFT", title: before.title, completedAt: null });
    expect(await db.esigningEnvelope.findUniqueOrThrow({ where: { id: done.envelopeId } })).toEqual(before);
    expect(await db.esigningEnvelopeRecipient.count({ where: { envelopeId, status: "QUEUED", accessTokenHash: null } })).toBe(2);
    expect(await db.esigningIssuedArtifact.count({ where: { envelopeId } })).toBe(0);
  });

  it("copies a declined one with its message and settings, without removed signers", async () => {
    const declined = await makeEnvelope("Declined copy pack");
    const [, second] = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: declined.envelopeId }, orderBy: { createdAt: "asc" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: second!.id }, data: { removedAt: new Date() } });
    const settings = {
      message: "Please sign by Friday",
      emailSubject: "Board resolution",
      reminderFrequencyDays: 5,
      reminderMaxCount: 2,
      notifySignersOnCompletion: false,
      copyCcOnCompletion: false,
    };
    // Addresses no screen shows: a copy must not go on mailing the signed PDFs to them.
    await setState(declined.envelopeId, { status: "DECLINED", ...settings, completionCopyEmails: ["hidden@kopi.example"] });
    const { envelopeId } = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: declined.envelopeId });
    expect(await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).toMatchObject({ status: "DRAFT", ...settings });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId } })).completionCopyEmails).toEqual([]);
    const signers = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId } });
    expect(signers.map((signer) => signer.name)).toEqual(["Mei Ling Tan"]);
    expect(await db.esigningRecipientDocument.count({ where: { envelopeId } })).toBe(1);
  });

  it("copies an expired one with SharePoint and generated documents", async () => {
    const lapsed = await makeEnvelope("Expired copy pack");
    await db.esigningEnvelopeDocument.update({
      where: { id: lapsed.envelopeDocumentId },
      data: { sourceKind: "SHAREPOINT", sharePointDriveId: "drive-1", sharePointItemId: "item-1" },
    });
    const bytes = await onePagePdf();
    const pdf = await storeFile(staff.ctx, { name: "Letter.pdf", mimeType: "application/pdf", bytes });
    const generated = await db.generatedDocument.create({
      data: { workspaceId: staff.workspaceId, createdById: staff.userId, title: "Letter", content: "x", status: "FINALIZED", pdfFileId: pdf.id },
    });
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: staff.workspaceId,
        envelopeId: lapsed.envelopeId,
        sourceKind: "GENERATED",
        generatedDocumentId: generated.id,
        fileName: "Letter.pdf",
        originalHash: createHash("sha256").update(bytes).digest("hex"),
        pageCount: 1,
        sortOrder: 1,
        fileSize: bytes.byteLength,
      },
    });
    await setState(lapsed.envelopeId, { status: "SENT", expiresAt: PAST });
    const { envelopeId } = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: lapsed.envelopeId });
    const documents = await db.esigningEnvelopeDocument.findMany({ where: { envelopeId }, orderBy: { sortOrder: "asc" } });
    expect(documents[0]).toMatchObject({ sourceKind: "SHAREPOINT", sharePointDriveId: "drive-1", sharePointItemId: "item-1" });
    expect(documents[0]!.storedFileId).not.toBeNull();
    expect(documents[1]).toMatchObject({ sourceKind: "GENERATED", generatedDocumentId: generated.id, storedFileId: null });
  });

  it("keeps no expiry once delivery is saved as Never, also in a copy of the copy", async () => {
    const dated = await makeEnvelope("Never pack");
    await setState(dated.envelopeId, { status: "VOIDED", voidedAt: new Date(), expiresAt: PAST });
    const first = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: dated.envelopeId });
    const delivery = { ...initialWizardState(null, null).delivery, expiryDays: 0 };
    await setEnvelopeDelivery(staff.ctx, { envelopeId: first.envelopeId, ...deliveryInput(delivery) });
    const saved = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: first.envelopeId } });
    expect([saved.expiryDays, saved.expiresAt]).toEqual([null, null]);
    await setState(first.envelopeId, { status: "VOIDED", voidedAt: new Date() });
    const second = await copyEnvelopeAsDraft(staff.ctx, { envelopeId: first.envelopeId });
    const again = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: second.envelopeId } });
    expect([again.expiryDays, again.expiresAt]).toEqual([null, null]);
    await setEnvelopeDelivery(staff.ctx, { envelopeId: second.envelopeId, ...deliveryInput({ ...delivery, expiryDays: 30 }) });
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: second.envelopeId } })).expiryDays).toBe(30);
  });

  it("opens the wizard on the copy from the button's action", async () => {
    mocks.ctx = staff.ctx;
    const form = new FormData();
    form.set("envelopeId", voidedId);
    const thrown = (await copyEnvelopeAction({} as never, form).catch((err: unknown) => err)) as { digest?: string };
    expect(thrown.digest).toMatch(/NEXT_REDIRECT;[a-z]+;\/documents\/esigning\/new\?envelope=c[a-z0-9]+&back=/);
    // Cancel in the wizard returns to the envelope the person copied from.
    expect(thrown.digest).toContain("&back=" + encodeURIComponent("/documents/esigning/" + voidedId) + ";");
  });
});

describe("why an envelope is closed", () => {
  it("names who voided it, when, and why", async () => {
    const original = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: voidedId } });
    const closure = await getEnvelopeClosure(staff.ctx, { envelopeId: voidedId });
    expect(closure).toEqual({ kind: "VOIDED", actor: "Mei Ling Tan", at: original.voidedAt, reason: "Wrong client" });
  });

  it("names the signer who declined and the reason", async () => {
    const declined = await makeEnvelope("Declined pack");
    const [signer] = await db.esigningEnvelopeRecipient.findMany({ where: { envelopeId: declined.envelopeId }, orderBy: { createdAt: "asc" } });
    const declinedAt = new Date("2026-12-03T03:00:00Z");
    await db.esigningEnvelopeRecipient.update({ where: { id: signer!.id }, data: { status: "DECLINED", declinedAt, declineReason: "Not my role" } });
    await setState(declined.envelopeId, { status: "DECLINED" });
    expect(await getEnvelopeClosure(staff.ctx, { envelopeId: declined.envelopeId })).toEqual({
      kind: "DECLINED",
      actor: "Mei Ling Tan",
      at: declinedAt,
      reason: "Not my role",
    });
  });

  it("reads a sent envelope past its expiry as expired, at the expiry moment", async () => {
    const lapsed = await makeEnvelope("Lapsed pack");
    await setState(lapsed.envelopeId, { status: "SENT", expiresAt: PAST });
    expect(await getEnvelopeClosure(staff.ctx, { envelopeId: lapsed.envelopeId })).toEqual({ kind: "EXPIRED", actor: null, at: PAST, reason: null });
  });

  it("gives nothing for a draft", async () => {
    const draft = await makeEnvelope("Open draft");
    expect(await getEnvelopeClosure(staff.ctx, { envelopeId: draft.envelopeId })).toBeNull();
  });
});
