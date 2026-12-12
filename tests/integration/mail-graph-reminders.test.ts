import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { clearTokenCache } from "@/lib/graph/clear-token-cache";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { sendRequestReminder } from "@/server/requests/send-request-reminder";
import { expectAllScripted } from "../helpers/fake-graph/expect-all-scripted";
import { installFakeGraph } from "../helpers/fake-graph/install-fake-graph";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// A reminder whose Graph send times out may have gone out: the daily jobs must treat it as sent and never mail it a second time.
const PATH = "/users/:mailbox/sendMail";
const DAY = 24 * 60 * 60 * 1000;
const savedMode = process.env.MAIL_MODE;
let storageDir: string;
const staffs: { workspaceId: string }[] = [];

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-graph-reminders-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
});

beforeEach(() => clearTokenCache());
afterEach(() => {
  process.env.MAIL_MODE = "outbox";
  expectAllScripted();
});

afterAll(async () => {
  for (const staff of staffs) await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  if (savedMode === undefined) delete process.env.MAIL_MODE;
  else process.env.MAIL_MODE = savedMode;
});

async function turnGraphOn(workspaceId: string) {
  await db.connector.create({
    data: {
      workspaceId,
      type: "SHAREPOINT",
      name: "Microsoft 365",
      provider: "microsoft-365",
      isDefault: true,
      configEncrypted: encryptText(
        JSON.stringify({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "m365-secret-made-up", mailbox: "office@firm.example", sendMail: true }),
      ),
    },
  });
  delete process.env.MAIL_MODE;
}

function timingOut() {
  return installFakeGraph().on("POST", PATH, () => {
    throw new DOMException("The operation timed out.", "TimeoutError");
  });
}

describe("reminder jobs after a Graph send that may have gone out", () => {
  it("the request reminder is not sent again on the next run", async () => {
    process.env.MAIL_MODE = "outbox";
    const staff = await makeVaultUser("m365-req-remind", [["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"]]);
    staffs.push(staff);
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Mei Ling Tan", firstName: "Mei Ling", lastName: "Tan" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "mei.ling@kopilane.example", isPrimary: true } });
    const created = await createDocumentRequest(staff.ctx, {
      companyId: staff.company.id, message: null, dueDate: null, reminderIntervalDays: 3, recipientContactIds: [contact.id], items: ["Bank statement"],
    });
    await sendDocumentRequest(staff.ctx, created.id);
    await db.clientRequest.update({ where: { id: created.id }, data: { nextReminderAt: new Date(Date.now() - 1000) } });
    await turnGraphOn(staff.workspaceId);
    const fake = timingOut();
    const now = new Date();
    expect((await sendRequestReminder(staff.ctx, created.id, now)).sent).toBe(1);
    const after = await db.clientRequest.findFirstOrThrow({ where: { id: created.id } });
    expect(after.nextReminderAt!.getTime()).toBeGreaterThan(now.getTime());
    expect(after.lastReminderAt?.getTime()).toBe(now.getTime());
    expect((await sendRequestReminder(staff.ctx, created.id, new Date(now.getTime() + DAY))).sent).toBe(0);
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });

  it("the signing reminder is recorded as sent and not sent again on the next run", async () => {
    process.env.MAIL_MODE = "outbox";
    const staff = await makeVaultUser("m365-sign-remind", [["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"]]);
    staffs.push(staff);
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
    await setEnvelopeDelivery(staff.ctx, {
      envelopeId, deliveryMethod: "EMAIL", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
    } as Parameters<typeof setEnvelopeDelivery>[1]);
    await sendEnvelope(staff.ctx, { envelopeId });
    const recipientId = set.recipients[0]!.id;
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { reminderFrequencyDays: 1, reminderMaxCount: 3 } });
    await turnGraphOn(staff.workspaceId);
    const fake = timingOut();
    const now = new Date(Date.now() + 2 * DAY);
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, now)).toEqual({ sent: 1, failed: 0 });
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, recipientId, action: "REMINDER_SENT" } })).toBe(1);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: recipientId } })).lastReminderAt?.getTime()).toBe(now.getTime());
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date(now.getTime() + 2 * 60 * 60 * 1000))).toEqual({ sent: 0, failed: 0 });
    expect(fake.calls("POST", PATH)).toHaveLength(1);
  });
});
