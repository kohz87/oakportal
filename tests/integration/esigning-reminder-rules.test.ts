import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { AppError } from "@/lib/errors";
import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";
import { DAY_MS, HOUR_MS } from "@/lib/time/ms-constants";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { claimReminderSlot } from "@/server/esigning/claim-reminder-slot";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { toAgentEnvelope } from "@/server/mcp/output/to-agent-envelope";
import { remindSigners } from "@/server/esigning/remind-signers";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { notifyActivatedSigners } from "@/server/esigning/public/notify-activated-signers";
import { EXPIRY_CHANGED } from "@/server/esigning/public/load-reminder-history";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

// Per-signer reminder rules, the expiry reminder and the mail outcomes. Mail is never sent over the network: sendMail is replaced
// for the addresses a test lists as failing or maybe-sent (as mail-maybe-sent-branches.test.ts does), and the rest go to the outbox.
const state = vi.hoisted(() => ({ fail: new Set<string>(), maybe: new Set<string>(), failNextEventWrite: false }));
vi.mock("@/server/esigning/public/write-signing-event", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/server/esigning/public/write-signing-event")>();
  return {
    writeSigningEvent: (...args: Parameters<typeof original.writeSigningEvent>) => {
      if (!state.failNextEventWrite) return original.writeSigningEvent(...args);
      state.failNextEventWrite = false;
      return Promise.reject(new Error("The database is away."));
    },
  };
});
vi.mock("@/lib/mail/send-mail", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/lib/mail/send-mail")>();
  const { leaving } = await import("./helpers/mail-leaves");
  return {
    ...original,
    sendMail: (ctx: Ctx, msg: { to: string[] }) => {
      const to = msg.to[0] ?? "";
      if (state.maybe.has(to)) return Promise.reject(new AppError("The mail may have been sent.", "MAIL_GRAPH_MAYBE_SENT", 502));
      if (state.fail.has(to)) return Promise.reject(new AppError("The mail could not be sent.", "MAIL_FAILED", 502));
      return leaving(original.sendMail)(ctx, msg as never);
    },
  };
});

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];
const MEI = { name: "Mei Ling Tan", email: "mei.ling@kopi.example" };
const ARUN = { name: "Arun Nair", email: "arun.nair@kopi.example" };
const PRIYA = { name: "Priya Shah", email: "priya.shah@kopi.example" };
const KOFI = { name: "Kofi Mensah", email: "kofi.mensah@kopi.example" };

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-reminder-rules-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-reminder-rules", GRANTS);
});

beforeEach(() => {
  state.fail.clear();
  state.maybe.clear();
  state.failNextEventWrite = false;
});

afterEach(() => {
  vi.useRealTimers();
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// A sent EMAIL envelope. Signers default to Mei Ling Tan and Arun Nair. Their invitations are mailed as part of the send.
async function sentEnvelope(signers: { name: string; email: string }[] = [MEI, ARUN]) {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: signers.map((s) => ({ ...s, type: "SIGNER" as const, documentIds: [doc.envelopeDocumentId] })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((r, i) => ({ envelopeDocumentId: doc.envelopeDocumentId, recipientId: r.id, page: 1, x: 0.1, y: 0.1 + i * 0.1, width: 0.3, height: 0.05, type: "SIGNATURE" as const })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: "EMAIL", expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  const ids = Object.fromEntries(set.recipients.map((r) => [r.name, r.id]));
  return { envelopeId, mei: ids[MEI.name]!, arun: ids[ARUN.name]!, ids };
}

// The cadence and the expiry set on the envelope by hand, as the wizard would save them.
async function setCadence(envelopeId: string, data: { reminderFrequencyDays?: number | null; reminderMaxCount?: number | null; expiryWarningDays?: number | null; expiresAt?: Date | null }) {
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data });
}

async function recipient(id: string) {
  return db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id } });
}

async function countMail(address: string, subjectPrefix: string) {
  return db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, to: { has: address }, subject: { startsWith: subjectPrefix } } });
}

async function countEvents(envelopeId: string, action: string) {
  return db.esigningEnvelopeEvent.count({ where: { envelopeId, action: action as never } });
}

async function eventMetadata(envelopeId: string, action: string) {
  const rows = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: action as never }, orderBy: { createdAt: "asc" } });
  return rows.map((row) => row.metadata as Record<string, unknown>);
}

describe("one reminder rule per signer (SIGN-11)", () => {
  it("a bulk reminder skips a signer reminded within the hour and emails the rest", async () => {
    const { envelopeId, mei } = await sentEnvelope();
    await resendToRecipient(staff.ctx, { envelopeId, recipientId: mei });
    const lastMei = (await recipient(mei)).lastReminderAt!;
    const beforeMei = await countMail(MEI.email, "");
    const result = await remindSigners(staff.ctx, { envelopeId });
    expect(result.reminded).toBe(1);
    expect(result.skipped).toEqual([{ name: MEI.name, nextAt: new Date(lastMei.getTime() + HOUR_MS) }]);
    expect(await countMail(MEI.email, "")).toBe(beforeMei);
    expect(await countMail(ARUN.email, "Reminder:")).toBe(1);
  });

  it("a resend within the hour of a bulk reminder is refused", async () => {
    const { envelopeId, mei } = await sentEnvelope();
    await remindSigners(staff.ctx, { envelopeId });
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId: mei })).rejects.toThrow(/last hour/);
  });

  it("a signer reminded by the daily job cannot be reminded by hand within the hour", async () => {
    const { envelopeId, mei, arun } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: 1, reminderMaxCount: 3 });
    const later = new Date(Date.now() + 2 * DAY_MS);
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, later)).toEqual({ sent: 2, failed: 0 });
    await expect(remindSigners(staff.ctx, { envelopeId })).rejects.toThrow(/next can be reminded after .* SGT/);
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId: mei })).rejects.toThrow(/last hour/);
    expect((await recipient(arun)).lastReminderAt?.getTime()).toBe(later.getTime());
  });

  it("a bulk reminder within the hour does not let the daily job mail the signer again", async () => {
    const { envelopeId } = await sentEnvelope();
    await remindSigners(staff.ctx, { envelopeId });
    const reminders = await countMail(MEI.email, "Reminder:");
    // The expiry reminder ignores the cadence, so only the hour can hold it back.
    await setCadence(envelopeId, { reminderFrequencyDays: 1, expiryWarningDays: 2, expiresAt: new Date(Date.now() + DAY_MS) });
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date(Date.now() + 30 * 60 * 1000))).toEqual({ sent: 0, failed: 0 });
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(0);
    expect(await countMail(MEI.email, "Reminder:")).toBe(reminders);
  });

  it("when every signer is inside the hour, the bulk reminder is refused with the next time", async () => {
    const { envelopeId } = await sentEnvelope();
    await remindSigners(staff.ctx, { envelopeId });
    await expect(remindSigners(staff.ctx, { envelopeId })).rejects.toThrow(/next can be reminded after .* SGT/);
  });

  it("getEnvelope gives staff each signer's next and last reminder; an agent gets no last reminder", async () => {
    const { envelopeId, mei } = await sentEnvelope();
    const before = await getEnvelope(staff.ctx, { envelopeId });
    expect(before.recipients.find((r) => r.id === mei)!.nextReminderAt).toBeNull();
    await resendToRecipient(staff.ctx, { envelopeId, recipientId: mei });
    const lastMei = (await recipient(mei)).lastReminderAt!;
    const after = await getEnvelope(staff.ctx, { envelopeId });
    const row = after.recipients.find((r) => r.id === mei)!;
    expect(row.nextReminderAt).toEqual(new Date(lastMei.getTime() + HOUR_MS));
    expect(row.lastReminderAt).toEqual(lastMei);
    const agent = await getEnvelope({ ...staff.ctx, actor: "agent" }, { envelopeId });
    expect(agent.recipients.find((r) => r.id === mei)!).not.toHaveProperty("lastReminderAt");
    // The agent tool's output is a fixed list of fields: nothing added for the envelope page reaches it.
    const out = toAgentEnvelope(after);
    const keys = (value: object) => Object.keys(value).sort();
    expect(keys(out)).toEqual(
      ["companyId", "companyName", "completedAt", "createdAt", "documents", "events", "expiresAt", "expiryDays", "id", "recipients", "sentAt", "signingOrder", "status", "title", "voidReason", "voidedAt"],
    );
    expect(keys(out.documents[0]!)).toEqual(["fileName", "id", "pageCount"]);
    expect(keys(out.recipients[0]!)).toEqual(["declineReason", "declinedAt", "id", "name", "role", "signedAt", "signingOrder", "status", "type", "viewedAt"]);
    expect(keys(out.events.find((event) => event.action === "SENT")!)).toEqual(["action", "createdAt", "mail", "maybeSent", "recipientId"]);
  });

  it("a failed bulk mail leaves the signer's slot as it was, records EMAIL_FAILED, and a retry sends", async () => {
    const { envelopeId, mei, arun } = await sentEnvelope();
    const beforeMei = await recipient(mei);
    const beforeArun = await recipient(arun);
    state.fail.add(MEI.email);
    state.fail.add(ARUN.email);
    await expect(remindSigners(staff.ctx, { envelopeId })).resolves.toMatchObject({ reminded: 0 });
    const afterMei = await recipient(mei);
    expect(afterMei.lastReminderAt).toEqual(beforeMei.lastReminderAt);
    expect(afterMei.updatedAt).toEqual(beforeMei.updatedAt);
    expect((await recipient(arun)).lastReminderAt).toEqual(beforeArun.lastReminderAt);
    const failed = await eventMetadata(envelopeId, "EMAIL_FAILED");
    expect(failed.filter((m) => m.mail === "reminder")).toHaveLength(2);
    state.fail.clear();
    expect(await remindSigners(staff.ctx, { envelopeId })).toMatchObject({ reminded: 2 });
  });

  it("two claims on one signer in separate transactions: the second is refused", async () => {
    const { mei } = await sentEnvelope();
    const scoped = getScopedDb(staff.ctx);
    const now = new Date();
    const first = await scoped.$transaction((tx) => claimReminderSlot(tx, staff.workspaceId, mei, now));
    const second = await scoped.$transaction((tx) => claimReminderSlot(tx, staff.workspaceId, mei, new Date(now.getTime() + 1000)));
    expect(first.claimed).toBe(true);
    expect(second.claimed).toBe(false);
  });

  it("two claims at the same moment: the one that read before the other committed is refused", async () => {
    const { mei } = await sentEnvelope();
    const scoped = getScopedDb(staff.ctx);
    const claim = (tx: Parameters<typeof claimReminderSlot>[0]) => claimReminderSlot(tx, staff.workspaceId, mei, new Date());
    const holding = Promise.withResolvers<void>();
    const release = Promise.withResolvers<void>();
    const first = scoped.$transaction(async (tx) => {
      const result = await claim(tx);
      holding.resolve();
      await release.promise;
      return result;
    });
    await holding.promise;
    // The first claim is not committed yet, so this one reads the signer as free and then waits on the row to write.
    const second = scoped.$transaction(claim);
    await new Promise((resolve) => setTimeout(resolve, 300));
    release.resolve();
    expect((await Promise.all([first, second])).map((result) => result.claimed)).toEqual([true, false]);
  });
});

describe("the expiry reminder (SIGN-02)", () => {
  const DAY_LEFT = () => new Date(Date.now() + DAY_MS);

  it("sends nothing when the switch is off", async () => {
    const { envelopeId } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: 3, expiryWarningDays: null, expiresAt: DAY_LEFT() });
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date());
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(0);
  });

  it("sends one expiry reminder per waiting signer past the cap, once only", async () => {
    const { envelopeId, mei, arun } = await sentEnvelope();
    const expiresAt = new Date(Date.now() + 36 * HOUR_MS);
    await setCadence(envelopeId, { reminderFrequencyDays: 3, reminderMaxCount: 1, expiryWarningDays: 2, expiresAt });
    for (const id of [mei, arun]) {
      await db.esigningEnvelopeEvent.create({ data: { workspaceId: staff.workspaceId, envelopeId, recipientId: id, action: "REMINDER_SENT" } });
    }
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).toEqual({ sent: 2, failed: 0 });
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(2);
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, to: { has: MEI.email }, createdAt: { gte: new Date(Date.now() - 60_000) } }, orderBy: { createdAt: "desc" } });
    // A boolean, so a failure never prints the signing link in the body.
    expect(mail.textBody.includes("Sign by " + formatDateTimeSgt(expiresAt))).toBe(true);
    const nextDay = new Date(Date.now() + DAY_MS);
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, nextDay)).toEqual({ sent: 0, failed: 0 });
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(2);
  });

  it("when a regular and an expiry reminder are both due, each signer gets one mail", async () => {
    const { envelopeId } = await sentEnvelope();
    const jobNow = new Date(Date.now() + 2 * DAY_MS);
    await setCadence(envelopeId, { reminderFrequencyDays: 1, reminderMaxCount: 3, expiryWarningDays: 2, expiresAt: new Date(jobNow.getTime() + 36 * HOUR_MS) });
    const beforeMei = await countMail(MEI.email, "");
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, jobNow)).toEqual({ sent: 2, failed: 0 });
    expect(await countMail(MEI.email, "")).toBe(beforeMei + 1);
    expect(await countEvents(envelopeId, "REMINDER_SENT")).toBe(0);
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(2);
  });

  it("signed, declined, not yet active and removed signers, and a voided envelope, get nothing", async () => {
    const { envelopeId, mei, arun, ids } = await sentEnvelope([MEI, ARUN, PRIYA, KOFI]);
    await db.esigningEnvelopeRecipient.update({ where: { id: mei }, data: { status: "SIGNED", signedAt: new Date() } });
    await db.esigningEnvelopeRecipient.update({ where: { id: arun }, data: { status: "DECLINED", declinedAt: new Date() } });
    await db.esigningEnvelopeRecipient.update({ where: { id: ids[PRIYA.name]! }, data: { status: "QUEUED" } });
    await db.esigningEnvelopeRecipient.update({ where: { id: ids[KOFI.name]! }, data: { removedAt: new Date() } });
    await setCadence(envelopeId, { reminderFrequencyDays: 3, expiryWarningDays: 2, expiresAt: new Date(Date.now() + DAY_MS) });
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).toEqual({ sent: 0, failed: 0 });
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(0);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "VOIDED" } });
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).toEqual({ sent: 0, failed: 0 });
  });

  it("with both reminders off, nothing is sent even when the expiry is near", async () => {
    const { envelopeId } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: null, expiryWarningDays: null, expiresAt: DAY_LEFT() });
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).toEqual({ sent: 0, failed: 0 });
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(0);
  });

  it("the reminder before expiry works without regular reminders, once, and again after the expiry is moved", async () => {
    const { envelopeId } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: null, expiryWarningDays: 2, expiresAt: DAY_LEFT() });
    expect((await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).sent).toBe(2);
    const later = new Date(Date.now() + 2 * 60 * 60 * 1000);
    expect((await sendDueSigningReminders(staff.ctx, envelopeId, later)).sent).toBe(0);
    await db.esigningEnvelopeEvent.create({ data: { workspaceId: staff.workspaceId, envelopeId, action: "CORRECTED", metadata: { change: EXPIRY_CHANGED } } });
    expect((await sendDueSigningReminders(staff.ctx, envelopeId, later)).sent).toBe(2);
  });
});

describe("mail outcomes", () => {
  it("a failed invitation is recorded per signer and the envelope is still sent", async () => {
    state.fail.add(MEI.email);
    state.fail.add(ARUN.email);
    const { envelopeId } = await sentEnvelope();
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).status).toBe("SENT");
    const failed = await eventMetadata(envelopeId, "EMAIL_FAILED");
    expect(failed.filter((m) => m.mail === "invite")).toHaveLength(2);
  });

  it("a signer's turn that comes up records a failed mail, and a maybe-sent one records EMAIL_SENT with maybeSent", async () => {
    const { envelopeId, arun } = await sentEnvelope();
    state.fail.add(MEI.email);
    state.maybe.add(ARUN.email);
    await notifyActivatedSigners(staff.workspaceId, envelopeId, [arun]);
    expect(await eventMetadata(envelopeId, "EMAIL_SENT")).toContainEqual({ mail: "invite", maybeSent: true });
    await notifyActivatedSigners(staff.workspaceId, envelopeId, [(await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { envelopeId, name: MEI.name } })).id]);
    expect(await eventMetadata(envelopeId, "EMAIL_FAILED")).toContainEqual({ mail: "invite" });
  });

  it("a failed resend is refused, records EMAIL_FAILED, and leaves no link-resent event or reminder time", async () => {
    const { envelopeId, mei } = await sentEnvelope();
    state.fail.add(MEI.email);
    await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId: mei })).rejects.toThrow();
    expect(await eventMetadata(envelopeId, "EMAIL_FAILED")).toContainEqual({ mail: "resend" });
    expect(await countEvents(envelopeId, "LINK_RESENT")).toBe(0);
    expect((await recipient(mei)).lastReminderAt).toBeNull();
  });

  it("a failed job mail does not stop the next signer being mailed", async () => {
    const { envelopeId, mei, arun } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: 1, reminderMaxCount: 3 });
    state.fail.add(MEI.email);
    const beforeArun = await countMail(ARUN.email, "Reminder:");
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date(Date.now() + 2 * DAY_MS));
    expect(await countMail(ARUN.email, "Reminder:")).toBe(beforeArun + 1);
    expect((await recipient(mei)).lastReminderAt).toBeNull();
    expect(await eventMetadata(envelopeId, "EMAIL_FAILED")).toContainEqual({ mail: "reminder" });
    expect((await recipient(arun)).lastReminderAt).not.toBeNull();
  });

  it("a database error after one signer's reminder is counted, and the next signer is still reminded", async () => {
    const { envelopeId } = await sentEnvelope();
    await setCadence(envelopeId, { reminderFrequencyDays: 3, expiryWarningDays: 2, expiresAt: new Date(Date.now() + DAY_MS) });
    const mails = async () => (await countMail(MEI.email, "Reminder:")) + (await countMail(ARUN.email, "Reminder:"));
    const before = await mails();
    state.failNextEventWrite = true;
    expect(await sendDueSigningReminders(staff.ctx, envelopeId, new Date())).toEqual({ sent: 1, failed: 1 });
    expect(await mails()).toBe(before + 2);
    expect(await countEvents(envelopeId, "EXPIRY_REMINDER_SENT")).toBe(1);
  });

  it("a link made by a reminder or resend is marked with that mail on its sent event", async () => {
    for (const mail of ["reminder", "resend"] as const) {
      const { envelopeId, mei } = await sentEnvelope([MEI]);
      await db.esigningEnvelopeRecipient.update({ where: { id: mei }, data: { accessTokenEncrypted: null, accessTokenHash: null } });
      state.fail.add(MEI.email);
      if (mail === "reminder") await remindSigners(staff.ctx, { envelopeId });
      else await expect(resendToRecipient(staff.ctx, { envelopeId, recipientId: mei })).rejects.toThrow();
      state.fail.clear();
      expect(await eventMetadata(envelopeId, "SENT")).toContainEqual({ mail });
    }
  });

  it("maybe-sent bulk and daily reminders carry maybeSent", async () => {
    const bulk = await sentEnvelope();
    state.maybe.add(MEI.email);
    await remindSigners(staff.ctx, { envelopeId: bulk.envelopeId });
    expect(await eventMetadata(bulk.envelopeId, "MANUAL_REMINDER_SENT")).toContainEqual({ maybeSent: true });

    const job = await sentEnvelope();
    await setCadence(job.envelopeId, { reminderFrequencyDays: 1, reminderMaxCount: 3 });
    state.maybe.add(ARUN.email);
    await sendDueSigningReminders(staff.ctx, job.envelopeId, new Date(Date.now() + 2 * DAY_MS));
    expect(await eventMetadata(job.envelopeId, "REMINDER_SENT")).toContainEqual({ maybeSent: true });
  });

  it("a maybe-sent invitation in sendEnvelope writes EMAIL_SENT with maybeSent", async () => {
    state.maybe.add(MEI.email);
    const { envelopeId } = await sentEnvelope();
    expect(await eventMetadata(envelopeId, "EMAIL_SENT")).toContainEqual({ mail: "invite", maybeSent: true });
  });

  it("an agent sees that an invitation only may have been sent", async () => {
    state.maybe.add(MEI.email);
    const { envelopeId, mei } = await sentEnvelope();
    const view = toAgentEnvelope(await getEnvelope(staff.ctx, { envelopeId }));
    expect(view.events).toContainEqual(expect.objectContaining({ action: "EMAIL_SENT", recipientId: mei, mail: "invite", maybeSent: true }));
  });

  it("getEnvelope events expose the mail kind and maybeSent", async () => {
    state.fail.add(ARUN.email);
    const { envelopeId } = await sentEnvelope();
    const view = await getEnvelope(staff.ctx, { envelopeId });
    expect(view.events).toContainEqual(expect.objectContaining({ action: "EMAIL_FAILED", mail: "invite", maybeSent: false }));
  });
});
