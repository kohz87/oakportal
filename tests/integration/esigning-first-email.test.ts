// A link mail is a "reminder" only to someone an earlier email is known to have reached: the header reminder and the daily job
// send the invitation or "your turn" otherwise. Also which "sent" events say the link is one staff share. The mail transport is
// faked and records what it was given; made-up people only.
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { DAY_MS } from "@/lib/time/ms-constants";

const state = vi.hoisted(() => ({ fails: false, ends: false, ended: 0, sent: [] as { to: string; subject: string; text: string }[] }));
vi.mock("@/lib/mail/send-mail", () => ({
  sendMail: async (_ctx: unknown, msg: { to: string[]; subject: string; text: string }) => {
    // The server ends here: whoever waits for this send never hears of it.
    if (state.ends) {
      state.ended += 1;
      return new Promise<never>(() => undefined);
    }
    if (state.fails) throw new Error("smtp down");
    state.sent.push({ to: msg.to[0]!, subject: msg.subject, text: msg.text });
    return { id: "m", mode: "smtp" };
  },
}));
vi.mock("@/lib/mail/resolve-mail-transport", () => ({ resolveMailTransport: async () => ({ kind: "smtp" }) }));

import { unrecordedMailIds } from "@/app/(staff)/documents/esigning/[id]/_lib/unrecorded-mail-ids";
import { activateRecipient } from "@/server/esigning/activate-recipient";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { previewReminders } from "@/server/esigning/preview-reminders";
import { remindSigners } from "@/server/esigning/remind-signers";
import { resendToRecipient } from "@/server/esigning/resend-to-recipient";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { activateNextSigners } from "@/server/esigning/public/activate-next-signers";
import { buildCertificateInput } from "@/server/esigning/public/build-certificate-input";
import { certificateEventCells } from "@/server/esigning/public/certificate-event-cells";
import { loadCompletionBundle } from "@/server/esigning/public/load-completion-bundle";
import { notifyActivatedSigners } from "@/server/esigning/public/notify-activated-signers";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makePdfBytes } from "./helpers/make-pdf-bytes";
import { makeVaultUser } from "./helpers/make-vault-user";
import { SIGNING_GRANTS } from "./helpers/signing-constants";

const SUBJECT = "Please sign: share transfer";
const MESSAGE = "Thanks for looking at this today.";
const MEI = "mei.ling@kopi.example";
const AHMAD = "ahmad.faiz@kopi.example";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-first-email-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-first-email", SIGNING_GRANTS);
});

beforeEach(() => {
  state.fails = false;
  state.sent.length = 0;
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// A sent envelope with staff's own subject and message. With two signers, Mei signs first and Ahmad is queued behind her.
async function sentEnvelope(options: { two?: boolean; deliveryMethod?: "EMAIL" | "SHARE_LINK"; inviteFails?: boolean; ends?: boolean } = {}) {
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, {
    envelopeId,
    source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes: await makePdfBytes(["Made-up share transfer text"]) } },
  });
  const people = [{ name: "Mei Ling Tan", email: MEI }, ...(options.two ? [{ name: "Ahmad Faiz", email: AHMAD }] : [])];
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: options.two ? "SEQUENTIAL" : "PARALLEL",
    recipients: people.map((person, index) => ({
      ...person, type: "SIGNER" as const, documentIds: [doc.envelopeDocumentId], order: options.two ? index + 1 : null,
    })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((r, i) => ({
      envelopeDocumentId: doc.envelopeDocumentId, recipientId: r.id, page: 1, x: 0.1, y: 0.1 + i * 0.1, width: 0.3, height: 0.05, type: "SIGNATURE" as const,
    })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId,
    emailSubject: SUBJECT,
    emailMessage: MESSAGE,
    deliveryMethod: options.deliveryMethod ?? "EMAIL",
    expiresAt: null,
    remindersEnabled: true,
    reminderEveryDays: 1,
    reminderMaxCount: 3,
    notifySignersOnCompletion: true,
    copyCcOnCompletion: false,
    attachCertificate: true,
    saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  state.fails = options.inviteFails ?? false;
  state.ends = options.ends ?? false;
  const sending = sendEnvelope(staff.ctx, { envelopeId });
  if (options.ends) await vi.waitFor(() => expect(state.ended).toBe(1), { timeout: 10_000 });
  else await sending;
  state.fails = false;
  state.ends = false;
  state.sent.length = 0;
  const ids = people.map((person) => set.recipients.find((r) => r.name === person.name)!.id);
  return { envelopeId, meiId: ids[0]!, ahmadId: ids[1] ?? "" };
}

// Whether the mail to this address carried staff's own subject and message. A boolean, so a failure never prints a link.
const ownInvitationTo = (email: string) => {
  const mail = state.sent.find((item) => item.to === email);
  return mail?.subject === SUBJECT && mail.text.includes(MESSAGE) && !mail.text.includes("this is a reminder");
};
const lastEvent = async (envelopeId: string, action: "MANUAL_REMINDER_SENT" | "REMINDER_SENT" | "EXPIRY_REMINDER_SENT", recipientId: string) =>
  db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, action, recipientId }, orderBy: { createdAt: "desc" } });
const reminderAudit = (envelopeId: string) =>
  db.auditLog.findFirstOrThrow({ where: { resourceId: envelopeId, action: "ESIGNING_REMINDERS_SENT" } });
const makeDue = (envelopeId: string) =>
  db.esigningEnvelopeRecipient.updateMany({ where: { envelopeId }, data: { updatedAt: new Date(Date.now() - 2 * DAY_MS), lastReminderAt: null } });

describe("a server that ends between marking the envelope sent and emailing", () => {
  const trail = async (envelopeId: string) => (await getEnvelope(staff.ctx, { envelopeId })).events;

  it("leaves a trail that names the signer, and Send again brings them the invitation and clears it", async () => {
    const { envelopeId, meiId } = await sentEnvelope({ ends: true });
    expect([...unrecordedMailIds(await trail(envelopeId))]).toEqual([meiId]);
    expect(await resendToRecipient(staff.ctx, { envelopeId, recipientId: meiId })).toMatchObject({ emailed: true, invitation: true });
    expect(ownInvitationTo(MEI)).toBe(true);
    expect([...unrecordedMailIds(await trail(envelopeId))]).toEqual([]);
  });

  it("an email that went, failed or was in doubt is recorded, for the first signer and the next", async () => {
    const { envelopeId, meiId, ahmadId } = await sentEnvelope({ two: true });
    expect([...unrecordedMailIds(await trail(envelopeId))]).toEqual([]);
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { status: "SIGNED" } });
    const due = await getScopedDb(staff.ctx).$transaction((tx) => activateNextSigners(tx, staff.workspaceId, envelopeId, "SEQUENTIAL"));
    expect([...unrecordedMailIds(await trail(envelopeId))]).toEqual([ahmadId]);
    await notifyActivatedSigners(staff.workspaceId, envelopeId, due);
    expect([...unrecordedMailIds(await trail(envelopeId))]).toEqual([]);
    expect([...unrecordedMailIds(await trail((await sentEnvelope({ inviteFails: true })).envelopeId))]).toEqual([]);
  });
});

describe("the header reminder", () => {
  it("sends the invitation, and records it as one, when the invitation failed", async () => {
    const { envelopeId, meiId } = await sentEnvelope({ inviteFails: true });
    expect((await previewReminders(staff.ctx, { envelopeId })).send[0]?.invitation).toBe(true);
    const result = await remindSigners(staff.ctx, { envelopeId });
    expect(result.invited).toEqual(["Mei Ling Tan"]);
    expect(ownInvitationTo(MEI)).toBe(true);
    expect((await lastEvent(envelopeId, "MANUAL_REMINDER_SENT", meiId)).metadata).toEqual({ sentAs: "invitation" });
    expect((await reminderAudit(envelopeId)).summary).toBe("Sent the invitation to 1 signer of Share transfer 2026");
  });

  it("records a failed one as an invitation that could not be sent, and shows a sent one as such in the list", async () => {
    const { envelopeId, meiId } = await sentEnvelope({ inviteFails: true });
    state.fails = true;
    await remindSigners(staff.ctx, { envelopeId });
    const failed = await db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, action: "EMAIL_FAILED" }, orderBy: { createdAt: "desc" } });
    expect(failed.metadata).toEqual({ mail: "reminder", sentAs: "invitation" });
    state.fails = false;
    await remindSigners(staff.ctx, { envelopeId });
    expect((await lastEvent(envelopeId, "MANUAL_REMINDER_SENT", meiId)).metadata).toEqual({ sentAs: "invitation" });
    const { rows } = await listEnvelopes(staff.ctx, {}, { followUp: true });
    expect(rows.find((row) => row.id === envelopeId)?.followUp?.lastActivity).toEqual(expect.objectContaining({ invitation: true }));
  });

  it("sends an ordinary reminder when the invitation went", async () => {
    const { envelopeId, meiId } = await sentEnvelope();
    expect((await previewReminders(staff.ctx, { envelopeId })).send[0]?.invitation).toBeUndefined();
    const result = await remindSigners(staff.ctx, { envelopeId });
    expect(result.invited).toBeUndefined();
    expect(state.sent[0]?.subject).toBe("Reminder: please sign Share transfer 2026");
    expect((await lastEvent(envelopeId, "MANUAL_REMINDER_SENT", meiId)).metadata).toBeNull();
    expect((await reminderAudit(envelopeId)).summary).toBe("Sent a reminder to 1 signer of Share transfer 2026");
  });

  it("tells a later signer whose first mail failed that it is their turn, and reminds the earlier one", async () => {
    const { envelopeId, ahmadId } = await sentEnvelope({ two: true });
    await getScopedDb(staff.ctx).$transaction((tx) => activateRecipient(tx, staff.ctx, envelopeId, { id: ahmadId }));
    state.fails = true;
    await notifyActivatedSigners(staff.workspaceId, envelopeId, [ahmadId]);
    state.fails = false;
    await remindSigners(staff.ctx, { envelopeId });
    const toAhmad = state.sent.find((item) => item.to === AHMAD)!;
    expect(toAhmad.subject).toBe(SUBJECT);
    expect(toAhmad.text.includes("it is now your turn to sign") && toAhmad.text.includes(MESSAGE)).toBe(true);
    expect(state.sent.find((item) => item.to === MEI)?.subject).toBe("Reminder: please sign Share transfer 2026");
    expect((await lastEvent(envelopeId, "MANUAL_REMINDER_SENT", ahmadId)).metadata).toEqual({ sentAs: "your-turn" });
  });
});

describe("the daily job", () => {
  it("sends the invitation when the invitation failed, counted as the reminder it replaces, then reminds", async () => {
    const { envelopeId, meiId } = await sentEnvelope({ inviteFails: true });
    await makeDue(envelopeId);
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date());
    expect(ownInvitationTo(MEI)).toBe(true);
    expect((await lastEvent(envelopeId, "REMINDER_SENT", meiId)).metadata).toEqual({ sentAs: "invitation" });
    state.sent.length = 0;
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date(Date.now() + 2 * DAY_MS));
    expect(state.sent[0]?.subject).toBe("Reminder: please sign Share transfer 2026");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "REMINDER_SENT" } })).toBe(2);
  });

  it("sends the invitation in place of the last reminder to someone never reached, once", async () => {
    const { envelopeId, meiId } = await sentEnvelope({ inviteFails: true });
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt: new Date(Date.now() + DAY_MS), expiryWarningDays: 3 } });
    await sendDueSigningReminders(staff.ctx, envelopeId, new Date());
    expect(ownInvitationTo(MEI)).toBe(true);
    expect((await lastEvent(envelopeId, "EXPIRY_REMINDER_SENT", meiId)).metadata).toEqual({ sentAs: "invitation" });
  });
});

describe("the certificate of an envelope whose links staff share", () => {
  it("says the link was created, for the first signer and for the next", async () => {
    const { envelopeId, meiId, ahmadId } = await sentEnvelope({ two: true, deliveryMethod: "SHARE_LINK" });
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { status: "SIGNED" } });
    await getScopedDb(staff.ctx).$transaction((tx) => activateNextSigners(tx, staff.workspaceId, envelopeId, "SEQUENTIAL"));
    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: "SENT" } });
    expect(events).toHaveLength(3);
    expect(events.every((event) => (event.metadata as { shared?: boolean } | null)?.shared === true)).toBe(true);
    expect(events.some((event) => event.recipientId === ahmadId)).toBe(true);
    const lines = buildCertificateInput(await loadCompletionBundle(staff.ctx, envelopeId), [], new Date()).events.map((event) => [certificateEventCells(event).event, certificateEventCells(event).details].join(" · ")).join("\n");
    expect(lines).toContain("Signing link created · for Mei Ling Tan");
    expect(lines).toContain("Signing link created · for Ahmad Faiz");
    expect(lines).not.toContain("Sent for signature");
  });
});
