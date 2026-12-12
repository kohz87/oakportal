import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { AppError, ConflictError } from "@/lib/errors";

// While state.maybe is on, every mail "may have been sent" (as a timed-out Graph send is); otherwise the local outbox takes it.
const state = vi.hoisted(() => ({ maybe: false, attempts: 0 }));
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return {
    ...original,
    sendMail: (ctx: Ctx, msg: { to: string[] }) => {
      if (state.maybe) {
        state.attempts++;
        return Promise.reject(new AppError("The mail may have been sent.", "MAIL_GRAPH_MAYBE_SENT", 502));
      }
      return leaving(original.sendMail)(ctx, msg as never);
    },
  };
});

import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { remindSigners } from "@/server/esigning/remind-signers";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { addFormField } from "@/server/forms/add-form-field";
import { createForm } from "@/server/forms/create-form";
import { publishForm } from "@/server/forms/publish-form";
import { createDocumentRequest } from "@/server/requests/create-document-request";
import { sendDocumentRequest } from "@/server/requests/send-document-request";
import { sendManualRequestReminder } from "@/server/requests/send-manual-request-reminder";
import { sendStageForm } from "@/server/tasks/stages/send-stage-form";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeStageWorkspace } from "./helpers/make-stage-workspace";
import { startStageTask } from "./helpers/make-stage-task";
import { makeVaultUser } from "./helpers/make-vault-user";
import type { StageWorkspace } from "./helpers/stage-workspace-type";

// The "may have been sent" branches added in review rounds: each treats the mail as sent (claim or throttle stays used, nothing mails
// it again) and records the doubt. Each test fails if its branch is reverted to a plain failure.
const GRANTS: ["esigning" | "vault", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
  ["vault", "READ"], ["vault", "CREATE"], ["vault", "UPDATE"],
];
let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let stage: StageWorkspace;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-maybe-sent-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("maybe-sent", GRANTS);
  stage = await makeStageWorkspace("maybe-sent-stage");
});
beforeEach(() => {
  state.maybe = false;
  state.attempts = 0;
});
afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, stage.ws.id);
  await rm(storageDir, { recursive: true, force: true });
});

const auditOf = (workspaceId: string, action: string, resourceId: string) => db.auditLog.findMany({ where: { workspaceId, action, resourceId } });

async function draftEnvelope() {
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
  return { envelopeId, recipientId: set.recipients[0]!.id };
}

async function sentEnvelope() {
  const made = await draftEnvelope();
  await sendEnvelope(staff.ctx, { envelopeId: made.envelopeId });
  return made;
}

describe("sendEnvelope", () => {
  it("lists a signer whose mail may have been sent apart from the failed ones, and audits the doubt", async () => {
    const { envelopeId, recipientId } = await draftEnvelope();
    state.maybe = true;
    const result = await sendEnvelope(staff.ctx, { envelopeId });
    expect(result.emailFailed).toEqual([]);
    expect(result.emailMaybeSent).toEqual([recipientId]);
    const rows = await auditOf(staff.workspaceId, "ESIGNING_ENVELOPE_EMAIL_MAYBE_SENT", envelopeId);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.summary).toContain("may have been sent");
    expect(rows[0]?.after).toEqual({ recipientIds: [recipientId] });
  });
});

describe("remindSigners", () => {
  it("counts a maybe-sent reminder as delivered, uses up the hour and sends nothing a second time", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    state.maybe = true;
    expect(await remindSigners(staff.ctx, { envelopeId })).toEqual({ reminded: 1, emailFailed: [], maybeSent: ["Mei Ling Tan"], skipped: [] });
    expect((await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: recipientId } })).lastReminderAt).not.toBeNull();
    expect(await auditOf(staff.workspaceId, "ESIGNING_REMINDERS_SENT", envelopeId)).toHaveLength(1);
    state.maybe = false;
    await expect(remindSigners(staff.ctx, { envelopeId })).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("resendToRecipient", () => {
  it("records a maybe-sent resend as sent: the hour is used up and the event and audit say so", async () => {
    const { envelopeId, recipientId } = await sentEnvelope();
    state.maybe = true;
    const result = await resendToRecipient(staff.ctx, { envelopeId, recipientId });
    expect(result).toMatchObject({ emailed: true, maybeSent: true });
    expect((await db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: recipientId } })).lastReminderAt).not.toBeNull();
    const event = await db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, recipientId, action: "LINK_RESENT" } });
    expect(event.metadata).toMatchObject({ emailed: true, maybeSent: true });
    const [audit] = await auditOf(staff.workspaceId, "ESIGNING_LINK_RESENT", envelopeId);
    expect(audit?.summary).toContain("may have been sent");
    state.maybe = false;
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId })).rejects.toBeInstanceOf(ConflictError);
  });
});

describe("sendManualRequestReminder", () => {
  it("counts a maybe-sent reminder as delivered, names the recipient, audits the doubt and keeps the 24-hour window", async () => {
    const contact = await db.contact.create({ data: { workspaceId: staff.workspaceId, fullName: "Siti Rahman", firstName: "Siti", lastName: "Rahman" } });
    await db.companyContact.create({ data: { workspaceId: staff.workspaceId, companyId: staff.company.id, contactId: contact.id, relationship: "Director" } });
    await db.contactDetail.create({ data: { workspaceId: staff.workspaceId, contactId: contact.id, detailType: "EMAIL", value: "siti@kopilane.example", isPrimary: true } });
    const created = await createDocumentRequest(staff.ctx, {
      companyId: staff.company.id, message: null, dueDate: null, reminderIntervalDays: 3, recipientContactIds: [contact.id], items: ["Bank statement"],
    });
    await sendDocumentRequest(staff.ctx, created.id);
    state.maybe = true;
    const result = await sendManualRequestReminder(staff.ctx, created.id);
    expect(result.sent).toBe(1);
    expect(result.failedRecipients).toEqual([]);
    expect(result.maybeSentRecipients).toEqual(["Siti Rahman"]);
    expect(result.note).toContain("may have been sent");
    expect(await auditOf(staff.workspaceId, "DOCUMENT_REQUEST_REMINDER_MAYBE_SENT", created.id)).toHaveLength(1);
    state.maybe = false;
    await expect(sendManualRequestReminder(staff.ctx, created.id)).rejects.toThrow(/last 24 hours/);
  });
});

describe("sendStageForm", () => {
  it("keeps the stage claimed when the mail may have been sent, and says so in the audit", async () => {
    const form = await createForm(stage.ctx, { title: "KYC declarations" });
    await addFormField(stage.ctx, { formId: form.id, type: "SHORT_TEXT", label: "Company name", isRequired: true });
    await publishForm(stage.ctx, form.id);
    const { taskId, stageId } = await startStageTask(stage, { name: "KYC declarations", actionType: "FORM_REQUEST", actionConfig: { formId: form.id } });
    state.maybe = true;
    const sent = await sendStageForm(stage.ctx, { stageId });
    expect(sent.maybeSent).toBe(true);
    expect((await db.taskStage.findUniqueOrThrow({ where: { id: stageId } })).linkedRecordId).toBe(sent.linkId);
    const [audit] = await auditOf(stage.ws.id, "TASK_STAGE_FORM_SENT", taskId);
    expect(audit?.summary).toContain("may have been sent");
    state.maybe = false;
    await expect(sendStageForm(stage.ctx, { stageId })).rejects.toBeInstanceOf(ConflictError);
    expect(state.attempts).toBe(1);
  });
});
