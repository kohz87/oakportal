// Mail off: the local outbox is the only transport. Nothing leaves the computer, so nothing may be recorded as emailed.
// Uses the real outbox (MAIL_MODE=outbox), no mocks, and made-up people.
import "./load-test-env";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { activityText } from "@/app/(staff)/documents/esigning/_lib/activity-text";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { DAY_MS } from "@/lib/time/ms-constants";
import { activateRecipient } from "@/server/esigning/activate-recipient";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { loadOutboundPlan } from "@/server/esigning/load-outbound-plan";
import { remindSigners } from "@/server/esigning/remind-signers";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { buildCertificateInput } from "@/server/esigning/public/build-certificate-input";
import { loadCompletionBundle } from "@/server/esigning/public/load-completion-bundle";
import { notifyActivatedSigners } from "@/server/esigning/public/notify-activated-signers";
import { notifySenderOfDecline } from "@/server/esigning/public/notify-sender-of-decline";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { askForCode } from "./helpers/ask-for-code";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-off-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-mail-off", SIGNING_GRANTS);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// A draft with the given signers, fields on each, and delivery by email. Returns the ids the cases need.
async function emailEnvelope(names: string[], order: "PARALLEL" | "SEQUENTIAL", extra: Record<string, unknown> = {}) {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
  });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: order,
    recipients: names.map((name) => ({
      name,
      email: name.toLowerCase().replace(/ /g, ".") + "@kopi.example",
      type: "SIGNER" as const,
      documentIds: [doc.envelopeDocumentId],
    })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((r, i) => ({
      envelopeDocumentId: doc.envelopeDocumentId,
      recipientId: r.id,
      page: 1,
      x: 0.1,
      y: 0.1 + i * 0.1,
      width: 0.3,
      height: 0.05,
      type: "SIGNATURE" as const,
    })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    deliveryMethod: "EMAIL",
    expiresAt: null,
    remindersEnabled: true,
    reminderEveryDays: 1,
    reminderMaxCount: 1,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: false,
    attachCertificate: true,
    saveToSharePoint: false,
    ...extra,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  return { envelopeId, recipientIds: set.recipients.map((r) => r.id) };
}

async function lastTextTo(email: string) {
  const row = await db.outboxEmail.findFirst({ where: { workspaceId: staff.workspaceId, to: { has: email } }, orderBy: { createdAt: "desc" } });
  return row?.textBody ?? "";
}

async function countEvents(envelopeId: string, action: string) {
  return db.esigningEnvelopeEvent.count({ where: { envelopeId, action: action as never } });
}

describe("mail off (outbox only)", () => {
  // Regression (GJ, M1): such an envelope was sent, the code went to the local outbox, and the signer could never sign.
  it("sendEnvelope refuses an envelope that asks for a one-time code and names the way out; with the plain link it goes, also without an address", async () => {
    const { envelopeId, recipientIds } = await emailEnvelope(["Koh Pei"], "PARALLEL");
    await askForCode(recipientIds[0]!);
    await expect(sendEnvelope(staff.ctx, { envelopeId })).rejects.toThrow(/email is not set up here.*choose “Signing link only”/);
    expect(await db.esigningEnvelope.findUniqueOrThrow({ where: { id: envelopeId }, select: { status: true } })).toEqual({ status: "DRAFT" });
    await db.esigningEnvelopeRecipient.update({ where: { id: recipientIds[0] }, data: { requiresAccessCode: false, accessMode: "EMAIL_LINK", email: null } });
    expect((await sendEnvelope(staff.ctx, { envelopeId })).links).toHaveLength(1);
    // The list says the link was made, not sent.
    const listed = (await listEnvelopes(staff.ctx, {}, { followUp: true })).rows.find((row) => row.id === envelopeId)!;
    expect(activityText(listed.followUp!.lastActivity!)).toContain("Signing link created");
  });

  it("sendEnvelope writes the link to the outbox, reports the signer as not emailed, and records EMAIL_FAILED with mailOff", async () => {
    const { envelopeId } = await emailEnvelope(["Mei Ling Tan"], "PARALLEL");
    const result = await sendEnvelope(staff.ctx, { envelopeId });
    expect(result.emailOff).toEqual(["Mei Ling Tan"]);
    const row = await db.outboxEmail.findFirst({ where: { workspaceId: staff.workspaceId, to: { has: "mei.ling.tan@kopi.example" } } });
    // Boolean checks throughout: a failure must never print a signing link.
    expect(row!.textBody.includes("/s/")).toBe(true);
    // One template family: intent first, the sender named, HTML beside the text, and the local outbox file carries both.
    const member = await db.user.findUniqueOrThrow({ where: { id: staff.ctx.userId! }, select: { name: true } });
    expect(row?.textBody.split("\n")[0]).toContain("asks you to sign Share transfer 2026");
    expect(row?.textBody.split("\n")[0]).toContain(member.name);
    expect(row!.htmlBody!.includes("Review and sign")).toBe(true);
    const eml = await readFile(join(storageDir, "outbox", row!.id + ".txt"), "utf8");
    expect(eml.includes("multipart/alternative")).toBe(true);
    expect(eml.indexOf("text/plain") < eml.indexOf("text/html")).toBe(true);
    // The same pattern the end-to-end flows read the link with.
    const fromEml = eml.match(/https?:\/\/[^\s]+\/s\/[A-Za-z0-9_-]+/)?.[0];
    expect(fromEml !== undefined && fromEml === /https?:\/\/\S+/.exec(row!.textBody)?.[0]).toBe(true);
    const failed = await db.esigningEnvelopeEvent.findFirst({ where: { envelopeId, action: "EMAIL_FAILED" } });
    expect(failed?.metadata).toEqual(expect.objectContaining({ mail: "invite", mailOff: true }));
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, resourceId: envelopeId, summary: { contains: "no signing email" } } });
    expect(audit).not.toBeNull();
  });

  it("remindSigners sends nothing as emailed: no reminder event, the hour is given back, and the signer is named", async () => {
    const { envelopeId } = await emailEnvelope(["Arun Nair"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId });
    const result = await remindSigners(staff.ctx, { envelopeId });
    expect(result.reminded).toBe(0);
    expect(result.notEmailed).toEqual(["Arun Nair"]);
    expect(await countEvents(envelopeId, "MANUAL_REMINDER_SENT")).toBe(0);
    const signer = await db.esigningEnvelopeRecipient.findFirst({ where: { envelopeId, type: "SIGNER" } });
    expect(signer?.lastReminderAt).toBeNull();
    const audit = await db.auditLog.findFirst({ where: { workspaceId: staff.workspaceId, resourceId: envelopeId, summary: { contains: "no email was sent" } } });
    expect(audit).not.toBeNull();
    // Nobody was ever reached, so what waits in the outbox is the invitation, not a reminder.
    const waiting = await lastTextTo("arun.nair@kopi.example");
    expect(waiting.includes("asks you to sign Share transfer 2026") && !waiting.includes("this is a reminder")).toBe(true);
  });

  it("resendToRecipient hands the link over without an email: emailed false, mailOff, and no LINK_RESENT", async () => {
    const { envelopeId, recipientIds } = await emailEnvelope(["Priya Nair"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId });
    const result = await resendToRecipient(staff.ctx, { envelopeId, recipientId: recipientIds[0] });
    expect(result).toEqual(expect.objectContaining({ emailed: false, mailOff: true }));
    expect(await countEvents(envelopeId, "LINK_RESENT")).toBe(0);
  });

  it("the daily job writes REMINDER_SENT with emailed false, so the cap and cadence advance and the job does not repeat daily", async () => {
    const { envelopeId } = await emailEnvelope(["Ken Lim"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId });
    await db.esigningEnvelopeRecipient.updateMany({ where: { envelopeId }, data: { updatedAt: new Date(Date.now() - 2 * DAY_MS) } });
    const now = new Date();
    await sendDueSigningReminders(staff.ctx, envelopeId, now);
    const later = new Date(now.getTime() + 2 * DAY_MS);
    await sendDueSigningReminders(staff.ctx, envelopeId, later);
    const reminders = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: "REMINDER_SENT" } });
    expect(reminders).toHaveLength(1);
    expect(reminders[0]?.metadata).toEqual(expect.objectContaining({ emailed: false, mailOff: true }));
    const waiting = await lastTextTo("ken.lim@kopi.example");
    expect(waiting.includes("asks you to sign") && !waiting.includes("this is a reminder")).toBe(true);
  });

  it("with no limit set, the daily job records one unsent reminder and then stops", async () => {
    const { envelopeId } = await emailEnvelope(["Teo Lin"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId });
    // An envelope from before the limit existed: reminders every day, no maximum.
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { reminderMaxCount: null } });
    await db.esigningEnvelopeRecipient.updateMany({ where: { envelopeId }, data: { updatedAt: new Date(Date.now() - 2 * DAY_MS) } });
    for (const days of [0, 2, 4]) await sendDueSigningReminders(staff.ctx, envelopeId, new Date(Date.now() + days * DAY_MS));
    expect(await countEvents(envelopeId, "REMINDER_SENT")).toBe(1);
  });

  it("notifyActivatedSigners records mailOff for the next signer", async () => {
    const { envelopeId, recipientIds } = await emailEnvelope(["Ng Wei", "Lim Hui"], "SEQUENTIAL");
    await sendEnvelope(staff.ctx, { envelopeId });
    // The second signer gets a link only when the first has signed; give it here, as signing would.
    await getScopedDb(staff.ctx).$transaction((tx) => activateRecipient(tx, staff.ctx, envelopeId, { id: recipientIds[1]! }));
    await notifyActivatedSigners(staff.workspaceId, envelopeId, [recipientIds[1]!]);
    const failed = await db.esigningEnvelopeEvent.findFirst({ where: { envelopeId, action: "EMAIL_FAILED", recipientId: recipientIds[1] } });
    expect(failed?.metadata).toEqual(expect.objectContaining({ mailOff: true }));
    expect((await lastTextTo("lim.hui@kopi.example")).includes("it is now your turn to sign")).toBe(true);
  });

  it("tells the sender of a decline with the reason, in the same template family", async () => {
    const { envelopeId } = await emailEnvelope(["Goh Min"], "PARALLEL");
    await notifySenderOfDecline(staff.workspaceId, envelopeId, { signerName: "Goh Min", reason: "Wrong figures" });
    const sender = await db.user.findUniqueOrThrow({ where: { id: staff.ctx.userId! }, select: { email: true } });
    const text = await lastTextTo(sender.email);
    expect(text).toContain("Goh Min declined to sign Share transfer 2026");
    expect(text).toContain("Reason given: Wrong figures");
    const row = await db.outboxEmail.findFirst({ where: { workspaceId: staff.workspaceId, to: { has: sender.email } } });
    expect(row?.htmlBody).toContain("Questions? Reply to this email");
  });

  it("the envelope list carries that no email went, and that a shared link was only created", async () => {
    const off = await emailEnvelope(["Yeo Kai"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId: off.envelopeId });
    const shared = await emailEnvelope(["Bay Ann"], "PARALLEL", { deliveryMethod: "SHARE_LINK" });
    await sendEnvelope(staff.ctx, { envelopeId: shared.envelopeId });
    const { rows } = await listEnvelopes(staff.ctx, {}, { followUp: true });
    const activityOf = (id: string) => rows.find((row) => row.id === id)?.followUp?.lastActivity;
    expect(activityOf(off.envelopeId)).toEqual(expect.objectContaining({ action: "EMAIL_FAILED", mail: "invite", notEmailed: true }));
    expect(activityOf(shared.envelopeId)).toEqual(expect.objectContaining({ action: "SENT", shared: true }));
  });

  it("loadOutboundPlan reports mailOff and one entry per signer", async () => {
    const { envelopeId } = await emailEnvelope(["Tan Wei", "Sim Yao"], "PARALLEL");
    const plan = await loadOutboundPlan(staff.ctx, { envelopeId });
    expect(plan.mailOff).toBe(true);
    // The sender, who is on no signer's row, has one of their own.
    expect(plan.people.filter((person) => person.key !== "sender").map((person) => person.name)).toEqual(["Tan Wei", "Sim Yao"]);
    expect(plan.people.filter((person) => person.key === "sender")).toHaveLength(1);
    // Nobody is promised an email (GJ, S1).
    const said = plan.people.flatMap((person) => person.receives.map((line) => line.text));
    expect(said).toContain("Manual link, now");
    for (const gone of ["Invitation email now", "On completion"]) expect(said).not.toContain(gone);
  });

  it("the certificate events leave out the emailed-false reminder and say signing link created, not sent for signature", async () => {
    const { envelopeId } = await emailEnvelope(["Ho Jun"], "PARALLEL");
    await sendEnvelope(staff.ctx, { envelopeId });
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date(Date.now() + 2 * DAY_MS));
    const bundle = await loadCompletionBundle(staff.ctx, envelopeId);
    const text = JSON.stringify(buildCertificateInput(bundle, [], new Date()).events);
    expect(text).not.toContain("Reminder sent");
    expect(text).not.toContain("Sent for signature");
    expect(text).toContain("Signing link created");
  });
});
