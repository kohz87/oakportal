import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { ConflictError, PermissionError } from "@/lib/errors";

// The outcome of fixing a signer's email and resending. The mail transport and the sender are faked: "ok" sends, "maybe" throws the
// may-have-been-sent error, "fail" throws a plain error. The transport is "outbox" when the local outbox would take the mail.
const state = vi.hoisted(() => ({ mail: "ok" as "ok" | "maybe" | "fail", transport: "smtp" as "smtp" | "outbox", attempts: 0, subject: "", text: "" }));
vi.mock("@/lib/mail/send-mail", async () => {
  const { AppError: Fake } = await import("@/lib/errors");
  return {
    sendMail: (_ctx: unknown, msg: { subject: string; text: string }) => {
      state.attempts++;
      state.subject = msg.subject;
      state.text = msg.text;
      if (state.mail === "maybe") return Promise.reject(new Fake("The mail may have been sent.", "MAIL_GRAPH_MAYBE_SENT", 502));
      if (state.mail === "fail") return Promise.reject(new Error("smtp down"));
      return Promise.resolve({ id: "m", mode: state.transport });
    },
  };
});
vi.mock("@/lib/mail/resolve-mail-transport", () => ({
  resolveMailTransport: async () => ({ kind: state.transport }),
}));

import { activateRecipient } from "@/server/esigning/activate-recipient";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { deliverSignerLink } from "@/server/esigning/deliver-signer-link";
import { fixEmailAndResend } from "@/server/esigning/fix-email-and-resend";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { notifyActivatedSigners } from "@/server/esigning/public/notify-activated-signers";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { signerLinkOutcomeText } from "@/app/(staff)/documents/esigning/[id]/_lib/signer-link-outcome-text";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { waitForLock } from "./helpers/wait-for-lock";

const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let reader: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-fix-resend-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("fix-resend", GRANTS);
  reader = await makeVaultUser("fix-resend-reader", [["esigning", "READ"]]);
});

beforeEach(() => {
  state.mail = "ok";
  state.transport = "smtp";
  state.attempts = 0;
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await deleteTestWorkspace(db, reader.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

const MEI = "Mei Ling Tan";
const AHMAD = "Ahmad Faiz";
const MEI_EMAIL = "mei.ling@kopi.example";
const MEI_NEW_EMAIL = "mei.ling.tan@kopi.example";
const AHMAD_EMAIL = "ahmad.faiz@kopi.example";

// A sent envelope. One signer (Mei) by default; with two, Mei signs first and Ahmad is queued behind her.
async function sentEnvelope(deliveryMethod: "EMAIL" | "SHARE_LINK", twoSigners = false, own: { emailSubject?: string; emailMessage?: string } = {}) {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const people = twoSigners
    ? [{ name: MEI, email: MEI_EMAIL }, { name: AHMAD, email: AHMAD_EMAIL }]
    : [{ name: MEI, email: MEI_EMAIL }];
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: twoSigners ? "SEQUENTIAL" : "PARALLEL",
    recipients: people.map((person, index) => ({
      name: person.name,
      email: person.email,
      type: "SIGNER",
      documentIds: [doc.envelopeDocumentId],
      order: twoSigners ? index + 1 : null,
    })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((recipient, index) => ({
      envelopeDocumentId: doc.envelopeDocumentId,
      recipientId: recipient.id,
      page: 1,
      x: 0.1,
      y: 0.6 + index * 0.1,
      width: 0.3,
      height: 0.05,
      type: "SIGNATURE",
    })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    ...own,
    envelopeId, deliveryMethod, expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  const meiId = set.recipients.find((recipient) => recipient.name === MEI)?.id ?? "";
  const ahmadId = set.recipients.find((recipient) => recipient.name === AHMAD)?.id ?? "";
  return { envelopeId, meiId, ahmadId };
}

// The stored link hash and email of one signer, as booleans and the address only. A hash is never printed.
const signerRow = (id: string) => db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id } });
const linkEvents = (envelopeId: string) => db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "LINK_RESENT" } });

describe("fixing a signer's email and resending their link", () => {
  it("emails the new address, says the old link is dead and uses up the hour", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    const before = await signerRow(meiId);
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "emailed", changed: true, oldLinkDead: true, oldLinkWorks: false, byEmail: true });
    const after = await signerRow(meiId);
    expect(after.email).toBe(MEI_NEW_EMAIL);
    expect(after.accessTokenHash !== before.accessTokenHash).toBe(true);
    expect(await linkEvents(envelopeId)).toBe(1);
    expect(after.lastReminderAt).not.toBeNull();
    expect(state.attempts).toBe(1);
  });

  it("hands the new link to staff for manual delivery, sends no mail and writes no resend audit", async () => {
    const { envelopeId, meiId } = await sentEnvelope("SHARE_LINK");
    const before = await signerRow(meiId);
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "share", changed: true, oldLinkDead: true, newLink: true, byEmail: false });
    const after = await signerRow(meiId);
    expect(after.accessTokenHash !== before.accessTokenHash).toBe(true);
    expect(state.attempts).toBe(0);
    expect(after.lastReminderAt).toBeNull();
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_LINK_RESENT", resourceId: envelopeId } })).toBe(0);
  });

  it("saves a queued signer's new address, sends nothing and leaves the link alone", async () => {
    const { envelopeId, ahmadId } = await sentEnvelope("EMAIL", true);
    const before = await signerRow(ahmadId);
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: ahmadId, email: "ahmad.faiz.new@kopi.example" });
    expect(result).toMatchObject({ kind: "not_waiting", changed: true, newLink: false });
    expect(result.nobodyAhead).toBeUndefined();
    expect((await signerRow(ahmadId)).email).toBe("ahmad.faiz.new@kopi.example");
    expect((await signerRow(ahmadId)).accessTokenHash === before.accessTokenHash).toBe(true);
    expect(state.attempts).toBe(0);
  });

  it("says nobody is ahead of a queued signer when everyone signs at once", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { status: "QUEUED" } });
    const result = await deliverSignerLink(staff.ctx, { envelopeId, recipientId: meiId });
    expect(result).toMatchObject({ kind: "not_waiting", nobodyAhead: true });
    expect(signerLinkOutcomeText({ ...result, changed: false }).message).not.toContain("turn");
  });

  it("refuses another signer's address and changes nothing", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL", true);
    const before = await signerRow(meiId);
    state.attempts = 0;
    await expect(fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: AHMAD_EMAIL })).rejects.toThrow(
      "Another signer already uses this email address.",
    );
    const after = await signerRow(meiId);
    expect(after.email).toBe(MEI_EMAIL);
    expect(after.accessTokenHash === before.accessTokenHash).toBe(true);
    expect(state.attempts).toBe(0);
  });

  it("resends to an unchanged address without rotating the link, and says so", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    const before = await signerRow(meiId);
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_EMAIL });
    expect(result).toMatchObject({ kind: "emailed", changed: false, newLink: false, oldLinkDead: false, oldLinkWorks: true });
    expect((await signerRow(meiId)).accessTokenHash === before.accessTokenHash).toBe(true);
    expect(state.attempts).toBe(1);
  });

  it("reports a failed resend inside the hour as failed, with the reason, and sends nothing", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { lastReminderAt: new Date() } });
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_EMAIL });
    expect(result).toMatchObject({ kind: "failed", oldLinkDead: false, changed: false });
    expect(typeof result.reason).toBe("string");
    expect(state.attempts).toBe(0);
  });

  it("returns a failed mail as a result, not a throw: the address is saved, the link is new and the old one is dead", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    const before = await signerRow(meiId);
    state.mail = "fail";
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "failed", oldLinkDead: true, changed: true });
    const after = await signerRow(meiId);
    expect(after.email).toBe(MEI_NEW_EMAIL);
    expect(after.accessTokenHash !== before.accessTokenHash).toBe(true);
    expect(after.lastReminderAt).toBeNull();
    expect(await linkEvents(envelopeId)).toBe(0);
  });

  it("reports a maybe-sent mail as maybe_sent, with the old link dead", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    state.mail = "maybe";
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "maybe_sent", oldLinkDead: true });
  });

  it("reports a local outbox as share with mailOff: nothing left this computer, so it is not a send", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    state.transport = "outbox";
    state.attempts = 0;
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "share", mailOff: true, oldLinkDead: true });
    // Nothing reached the signer, so nothing may record that it did.
    expect(await linkEvents(envelopeId)).toBe(0);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_LINK_RESENT", resourceId: envelopeId } })).toBe(0);
    expect((await signerRow(meiId)).lastReminderAt).toBeNull();
    expect(state.attempts).toBe(0);
  });

  it("does not promise a queued signer an email when mail goes to the local outbox", async () => {
    const { envelopeId, ahmadId } = await sentEnvelope("EMAIL", true);
    state.transport = "outbox";
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: ahmadId, email: "ahmad.faiz.new@kopi.example" });
    expect(result).toMatchObject({ kind: "not_waiting", mailOff: true, changed: true });
    const text = signerLinkOutcomeText(result);
    expect(text.message).toContain("Copy their link");
    expect(text.message).not.toContain("emailed");
  });

  it("offers the new link of a migrated signer as a copy when mail goes to the local outbox", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { accessTokenHash: null, accessTokenEncrypted: null } });
    state.transport = "outbox";
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "share", mailOff: true, newLink: true });
    expect(signerLinkOutcomeText(result).copy?.label).toBe("Copy link for " + MEI);
    expect(await linkEvents(envelopeId)).toBe(0);
  });

  it("audits a copy of the link as shown to staff, not as copied", async () => {
    const { envelopeId, meiId } = await sentEnvelope("SHARE_LINK");
    await getRecipientLink(staff.ctx, { envelopeId, recipientId: meiId });
    const rows = await db.auditLog.findMany({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_LINK_COPIED", resourceId: envelopeId } });
    expect(rows.map((row) => row.summary)).toContain("Showed the signing link for " + MEI + " to staff");
  });

  it("gives a migrated signer with no stored link a new one, which the outcome offers as a copy", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { accessTokenHash: null, accessTokenEncrypted: null } });
    state.mail = "fail";
    const result = await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(result).toMatchObject({ kind: "failed", newLink: true, oldLinkDead: false });
    const text = signerLinkOutcomeText(result);
    expect(text.copy?.label).toBe("Copy link for " + MEI);
    expect(text.message).not.toContain("still works");
  });

  it("does not claim the old link no longer works when the hour blocks a resend", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { lastReminderAt: new Date() } });
    const result = await deliverSignerLink(staff.ctx, { envelopeId, recipientId: meiId });
    expect(result).toMatchObject({ kind: "failed", newLink: false });
    expect(signerLinkOutcomeText({ ...result, changed: false }).message).not.toContain("no longer works");
  });

  const OWN = { emailSubject: "Please sign: share transfer", emailMessage: "Thanks for looking at this today." };
  // Whether the last mail carried staff's own subject and message. A boolean, so a failure never prints the link.
  const isOwnInvitation = () => state.subject === OWN.emailSubject && state.text.includes(OWN.emailMessage) && !state.text.includes("this is a reminder");

  it("sends the invitation, with its own subject and message, to a corrected address", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL", false, OWN);
    await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(isOwnInvitation()).toBe(true);
  });

  it("sends the invitation again when it never went, and a reminder once it has", async () => {
    state.mail = "fail";
    const { envelopeId, meiId } = await sentEnvelope("EMAIL", false, OWN);
    state.mail = "ok";
    await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_EMAIL });
    expect(isOwnInvitation()).toBe(true);
    await db.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { lastReminderAt: null } });
    await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_EMAIL });
    expect(state.subject).toBe("Reminder: please sign Share transfer 2026");
  });

  it("sends a reminder when the invitation went", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL", false, OWN);
    await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_EMAIL });
    expect(state.subject).toBe("Reminder: please sign Share transfer 2026");
  });

  it("tells a later signer whose first mail failed that it is their turn", async () => {
    const { envelopeId, ahmadId } = await sentEnvelope("EMAIL", true);
    await getScopedDb(staff.ctx).$transaction((tx) => activateRecipient(tx, staff.ctx, envelopeId, { id: ahmadId }));
    state.mail = "fail";
    await notifyActivatedSigners(staff.workspaceId, envelopeId, [ahmadId]);
    state.mail = "ok";
    await fixEmailAndResend(staff.ctx, { envelopeId, recipientId: ahmadId, email: AHMAD_EMAIL });
    expect(state.subject).toBe("Your turn to sign: Share transfer 2026");
    const resent = await db.esigningEnvelopeEvent.findFirstOrThrow({ where: { envelopeId, action: "LINK_RESENT", recipientId: ahmadId } });
    expect(resent.metadata).toEqual({ emailed: true, sentAs: "your-turn" });
    const audit = await db.auditLog.findFirstOrThrow({ where: { resourceId: envelopeId, action: "ESIGNING_LINK_RESENT" } });
    expect(audit.summary).toBe("Sent the invitation to " + AHMAD);
  });

  it("refuses a read-only person before anything is read or sent", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    state.attempts = 0;
    await expect(deliverSignerLink(reader.ctx, { envelopeId, recipientId: meiId })).rejects.toBeInstanceOf(PermissionError);
    expect(state.attempts).toBe(0);
  });

  it("asks the new person to agree: the consent and the opening of the one before are cleared, and the trail keeps them", async () => {
    const { envelopeId, meiId } = await sentEnvelope("EMAIL");
    const { sessionVersion } = await signerRow(meiId);
    const wrong = { recipientId: meiId, envelopeId, sessionVersion, ip: "203.0.113.66", userAgent: "ZZ wrong device", now: new Date() };
    await recordConsent(publicSigningCtx(staff.workspaceId, MEI, meiId), wrong);
    await fixRecipientEmail(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    expect(await signerRow(meiId)).toMatchObject({ email: MEI_NEW_EMAIL, consentedAt: null, consentIp: null, consentUserAgent: null, viewedAt: null });
    const session = await loadSigningSession(publicSigningCtx(staff.workspaceId, MEI, meiId), { recipientId: meiId, accessVerified: true, now: new Date() });
    expect(session.state).toBe("consent");
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId, action: "CONSENTED", ipAddress: "203.0.113.66" } })).toBe(1);
  });

  it("changes nothing for a signer who signed while the correction waited for the signing lock", async () => {
    const { envelopeId, meiId } = await sentEnvelope("SHARE_LINK");
    let fixing: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${envelopeId}))`;
      fixing = fixRecipientEmail(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL }).then(() => "changed", (err: unknown) => err);
      await waitForLock(tx);
      await tx.esigningEnvelopeRecipient.update({ where: { id: meiId }, data: { status: "SIGNED", signedAt: new Date() } });
    });
    expect(await fixing).toBeInstanceOf(ConflictError);
    expect((await signerRow(meiId)).email).toBe(MEI_EMAIL);
  });

  it("does not record the consent of somebody whose link was replaced a moment before", async () => {
    const { envelopeId, meiId } = await sentEnvelope("SHARE_LINK");
    const { sessionVersion } = await signerRow(meiId);
    await fixRecipientEmail(staff.ctx, { envelopeId, recipientId: meiId, email: MEI_NEW_EMAIL });
    const late = recordConsent(publicSigningCtx(staff.workspaceId, MEI, meiId), { recipientId: meiId, envelopeId, sessionVersion, ip: null, userAgent: null, now: new Date() });
    await expect(late).rejects.toBeInstanceOf(ConflictError);
    expect((await signerRow(meiId)).consentedAt).toBeNull();
  });
});
