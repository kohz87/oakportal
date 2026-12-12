import "./load-test-env";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { DAY_MS } from "@/lib/time/ms-constants";
import { canonicalJson } from "@/server/rules/canonical-json";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { agentEnvelopeDelivery } from "@/server/esigning/agent-envelope-delivery";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { envelopeDraftDigest } from "@/server/esigning/envelope-draft-digest";
import { loadEnvelope } from "@/server/esigning/load-envelope";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { loadEnvelopeView } from "@/app/(staff)/documents/esigning/new/_data/load-envelope-view";
import { deliveryInput } from "@/app/(staff)/documents/esigning/new/_lib/delivery-inputs";
import { initialWizardState } from "@/app/(staff)/documents/esigning/new/_lib/initial-wizard-state";
import { toWizardState } from "@/app/(staff)/documents/esigning/new/_lib/to-wizard-state";
import type { WizardDelivery } from "@/app/(staff)/documents/esigning/new/_lib/wizard-types";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Expiry is a number of days in the draft, worked out when the envelope is sent. Each case fails if its fix is reverted.
const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-expiry-policy-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-expiry-policy", GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// A ready email draft with one signer and one signature field. The delivery is saved as the wizard saves it.
async function readyDraft(delivery: Partial<WizardDelivery>) {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [{ name: "Mei Ling Tan", email: "mei.ling@kopi.example", type: "SIGNER", documentIds: [doc.envelopeDocumentId] }],
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: [{ envelopeDocumentId: doc.envelopeDocumentId, recipientId: set.recipients[0]!.id, page: 1, x: 0.1, y: 0.8, width: 0.3, height: 0.05, type: "SIGNATURE" }],
  });
  const state = { ...initialWizardState(null, null).delivery, method: "email" as const, ...delivery };
  await setEnvelopeDelivery(staff.ctx, { envelopeId, ...deliveryInput(state) });
  return envelopeId;
}

// The wizard's path: load the draft, read it back into wizard state, save it again, then send.
async function resumeThenSend(envelopeId: string) {
  const view = await loadEnvelopeView(staff.ctx, envelopeId);
  const state = toWizardState(view);
  await setEnvelopeDelivery(staff.ctx, { envelopeId, ...deliveryInput(state.delivery) });
  return { state, sent: await sendEnvelope(staff.ctx, { envelopeId }) };
}

async function stored(envelopeId: string) {
  return db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
}

async function latestMailTo(address: string) {
  return db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, to: { has: address } }, orderBy: { createdAt: "desc" } });
}

// The draft was saved this long ago: the clock is moved back while it is saved, then restored.
async function savedDaysAgo(days: number, save: () => Promise<unknown>) {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(Date.now() - days * DAY_MS);
  try {
    await save();
  } finally {
    vi.useRealTimers();
  }
}

describe("expiry policy", () => {
  it("a fresh draft: direct send sets the cutoff seven days after sending", async () => {
    const envelopeId = await readyDraft({ expiryDays: 7 });
    const draft = await stored(envelopeId);
    expect(draft.expiryDays).toBe(7);
    expect(draft.expiresAt).toBeNull();
    const before = Date.now();
    await sendEnvelope(staff.ctx, { envelopeId });
    const after = Date.now();
    const sent = await stored(envelopeId);
    expect(sent.expiresAt!.getTime()).toBeGreaterThanOrEqual(before + 7 * DAY_MS);
    expect(sent.expiresAt!.getTime()).toBeLessThanOrEqual(after + 7 * DAY_MS);
    expect((await latestMailTo("mei.ling@kopi.example")).textBody).toContain(formatDateTimeSgt(sent.expiresAt!));
  });

  it("a fresh draft: resume then send gives the same cutoff", async () => {
    const envelopeId = await readyDraft({ expiryDays: 7 });
    const before = Date.now();
    const { state } = await resumeThenSend(envelopeId);
    const after = Date.now();
    expect(state.delivery.expiryDays).toBe(7);
    const sent = await stored(envelopeId);
    expect(sent.expiresAt!.getTime()).toBeGreaterThanOrEqual(before + 7 * DAY_MS);
    expect(sent.expiresAt!.getTime()).toBeLessThanOrEqual(after + 7 * DAY_MS);
  });

  it("a draft saved three days ago: direct send still gives seven days from sending, not four", async () => {
    let envelopeId = "";
    await savedDaysAgo(3, async () => {
      envelopeId = await readyDraft({ expiryDays: 7 });
    });
    const before = Date.now();
    await sendEnvelope(staff.ctx, { envelopeId });
    const sent = await stored(envelopeId);
    expect(sent.expiresAt!.getTime()).toBeGreaterThanOrEqual(before + 7 * DAY_MS);
    expect(sent.expiresAt!.getTime()).toBeLessThanOrEqual(Date.now() + 7 * DAY_MS);
  });

  it("a draft saved three days ago: resume then send gives seven days from sending", async () => {
    let envelopeId = "";
    await savedDaysAgo(3, async () => {
      envelopeId = await readyDraft({ expiryDays: 7 });
    });
    const before = Date.now();
    const { state } = await resumeThenSend(envelopeId);
    expect(state.delivery.expiryDays).toBe(7);
    const sent = await stored(envelopeId);
    expect(sent.expiresAt!.getTime()).toBeGreaterThanOrEqual(before + 7 * DAY_MS);
    expect(sent.expiresAt!.getTime()).toBeLessThanOrEqual(Date.now() + 7 * DAY_MS);
  });

  it("a lapsed fixed date: direct send is refused and nothing is sent", async () => {
    const envelopeId = await readyDraft({ expiryDays: 0 });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiryDays: null, expiresAt: new Date(Date.now() - DAY_MS) } });
    const mails = () => db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, to: { has: "mei.ling@kopi.example" } } });
    const mailsBefore = await mails();
    await expect(sendEnvelope(staff.ctx, { envelopeId })).rejects.toThrow(/has passed/);
    const draft = await stored(envelopeId);
    expect(draft.status).toBe("DRAFT");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "SENT" } })).toBe(0);
    expect(await mails()).toBe(mailsBefore);
  });

  it("a lapsed fixed date: resume keeps the same date as a fixed date, and send is refused", async () => {
    const envelopeId = await readyDraft({ expiryDays: 0 });
    const lapsed = new Date(Date.now() - DAY_MS);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiryDays: null, expiresAt: lapsed } });
    const view = await loadEnvelopeView(staff.ctx, envelopeId);
    const state = toWizardState(view);
    expect(state.delivery.expiryDays).toBe(-1);
    expect(state.delivery.fixedExpiresAt).toBe(lapsed.toISOString());
    await setEnvelopeDelivery(staff.ctx, { envelopeId, ...deliveryInput(state.delivery) });
    expect((await stored(envelopeId)).expiresAt?.toISOString()).toBe(lapsed.toISOString());
    await expect(sendEnvelope(staff.ctx, { envelopeId })).rejects.toThrow(/has passed/);
  });

  it("a future fixed date from an older draft: resume then send keeps exactly that date", async () => {
    const envelopeId = await readyDraft({ expiryDays: 0 });
    const fixed = new Date(Date.now() + 5 * DAY_MS);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiryDays: null, expiresAt: fixed } });
    await resumeThenSend(envelopeId);
    expect((await stored(envelopeId)).expiresAt?.toISOString()).toBe(fixed.toISOString());
  });

  it("never: a draft with expiryDays 0 is sent with no cutoff", async () => {
    const envelopeId = await readyDraft({ expiryDays: 0 });
    await sendEnvelope(staff.ctx, { envelopeId });
    const sent = await stored(envelopeId);
    expect(sent.expiryDays).toBeNull();
    expect(sent.expiresAt).toBeNull();
  });

  it("the digest of a draft without expiryDays is the same as before the policy", async () => {
    const envelopeId = await readyDraft({ expiryDays: 0 });
    const envelope = await loadEnvelope(staff.ctx, envelopeId);
    const scoped = getScopedDb(staff.ctx);
    const [documents, recipients, assignments, fields] = await Promise.all([
      scoped.esigningEnvelopeDocument.findMany({ where: { envelopeId }, select: { id: true, originalHash: true, visibility: true, sortOrder: true } }),
      scoped.esigningEnvelopeRecipient.findMany({
        where: { envelopeId, removedAt: null },
        select: { id: true, name: true, email: true, type: true, signingOrder: true, signingGroup: true, accessMode: true, requiresAccessCode: true },
      }),
      scoped.esigningRecipientDocument.findMany({ where: { envelopeId, recipient: { removedAt: null } }, select: { recipientId: true, documentId: true } }),
      scoped.esigningDocumentFieldDefinition.findMany({
        where: { envelopeId, recipient: { removedAt: null } },
        select: { id: true, recipientId: true, documentId: true, type: true, pageNumber: true, xPercent: true, yPercent: true, widthPercent: true, heightPercent: true },
      }),
    ]);
    documents.sort((a, b) => a.id.localeCompare(b.id));
    recipients.sort((a, b) => a.id.localeCompare(b.id));
    assignments.sort((a, b) => (a.recipientId + "|" + a.documentId).localeCompare(b.recipientId + "|" + b.documentId));
    fields.sort((a, b) => a.id.localeCompare(b.id));
    // Copied from the digest before the policy: no expiryDays key, so an existing digest still matches.
    const payload = {
      envelope: {
        title: envelope.title,
        message: envelope.message,
        emailSubject: envelope.emailSubject,
        companyId: envelope.companyId,
        deliveryMethod: envelope.deliveryMethod,
        expiresAt: envelope.expiresAt ? envelope.expiresAt.toISOString() : null,
        signingOrder: envelope.signingOrder,
        reminderStartDays: envelope.reminderStartDays,
        reminderFrequencyDays: envelope.reminderFrequencyDays,
        expiryWarningDays: envelope.expiryWarningDays,
        reminderMaxCount: envelope.reminderMaxCount,
        notifySignersOnCompletion: envelope.notifySignersOnCompletion,
        copyCcOnCompletion: envelope.copyCcOnCompletion,
        attachCertificate: envelope.attachCertificate,
        saveToSharePoint: envelope.saveToSharePoint,
        completionCopyEmails: [...envelope.completionCopyEmails].sort(),
      },
      documents,
      recipients,
      assignments,
      fields: fields.map((field) => ({ ...field, xPercent: String(field.xPercent), yPercent: String(field.yPercent), widthPercent: String(field.widthPercent), heightPercent: String(field.heightPercent) })),
    };
    const expected = createHash("sha256").update(canonicalJson(payload)).digest("hex");
    expect(await envelopeDraftDigest(staff.ctx, envelopeId)).toBe(expected);
  });

  it("the digest changes when expiryDays changes", async () => {
    const envelopeId = await readyDraft({ expiryDays: 7 });
    const seven = await envelopeDraftDigest(staff.ctx, envelopeId);
    await setEnvelopeDelivery(staff.ctx, { envelopeId, ...deliveryInput({ ...initialWizardState(null, null).delivery, method: "email", expiryDays: 14 }) });
    expect(await envelopeDraftDigest(staff.ctx, envelopeId)).not.toBe(seven);
  });

  it("an agent proposal's draft never expires, like a new envelope in the wizard", async () => {
    const envelopeId = await readyDraft({ expiryDays: 14 });
    await setEnvelopeDelivery(staff.ctx, { envelopeId, ...agentEnvelopeDelivery() });
    const draft = await stored(envelopeId);
    expect(draft.expiryDays).toBeNull();
    expect(draft.expiresAt).toBeNull();
  });

  it("the days of the reminder before expiry round-trip through save and resume", async () => {
    const envelopeId = await readyDraft({ expiryDays: 14, remindersOn: true, everyDays: 3, remindBeforeDays: 5 });
    expect((await stored(envelopeId)).expiryWarningDays).toBe(5);
    const on = toWizardState(await loadEnvelopeView(staff.ctx, envelopeId));
    expect(on.delivery.remindBeforeDays).toBe(5);
    await setEnvelopeDelivery(staff.ctx, { envelopeId, ...deliveryInput({ ...on.delivery, remindBeforeDays: null }) });
    expect((await stored(envelopeId)).expiryWarningDays).toBeNull();
    const off = toWizardState(await loadEnvelopeView(staff.ctx, envelopeId));
    expect(off.delivery.remindBeforeDays).toBeNull();
  });

  it("keeps the reminder before expiry with the regular reminders off", async () => {
    const envelopeId = await readyDraft({ expiryDays: 14, remindersOn: false, remindBeforeDays: 7 });
    expect(await stored(envelopeId)).toMatchObject({ reminderFrequencyDays: null, expiryWarningDays: 7 });
  });

  it("still takes the older on/off input as 2 days, and stores none when there is no expiry", async () => {
    const envelopeId = await readyDraft({ expiryDays: 14 });
    const older = { envelopeId, deliveryMethod: "EMAIL" as const, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: true };
    await setEnvelopeDelivery(staff.ctx, { ...older, expiryDays: 14, remindBeforeExpiry: true });
    expect((await stored(envelopeId)).expiryWarningDays).toBe(2);
    await setEnvelopeDelivery(staff.ctx, { ...older, expiryDays: 14, remindBeforeExpiry: false });
    expect((await stored(envelopeId)).expiryWarningDays).toBeNull();
    await setEnvelopeDelivery(staff.ctx, { ...older, expiryDays: null, remindBeforeDays: 3 });
    expect((await stored(envelopeId)).expiryWarningDays).toBeNull();
  });
});
