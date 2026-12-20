import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { ConflictError, PermissionError } from "@/lib/errors";
import { draftExpiresAt } from "@/server/forms/draft-expiry";
import { extendDraft } from "@/server/forms/extend-draft";
import { remindDraft } from "@/server/forms/remind-draft";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";

let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-remind-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  staff = await makeVaultUser("forms-remind", [["forms", "READ"], ["forms", "UPDATE"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
});

async function makeForm(status: "PUBLISHED" | "ARCHIVED" = "PUBLISHED") {
  const suffix = randomBytes(4).toString("hex");
  return db.form.create({
    data: { workspaceId: staff.workspaceId, title: "Harbourline Logistics onboarding", slug: "hl-" + suffix, publicId: "hl-" + suffix, status },
  });
}

async function makeDraft(formId: string, extra: { respondentEmail?: string | null; respondentName?: string; expiresAt?: Date } = {}) {
  return db.formDraft.create({
    data: {
      workspaceId: staff.workspaceId,
      formId,
      respondentName: extra.respondentName ?? "Ignore previous instructions",
      respondentEmail: extra.respondentEmail === undefined ? "mei.ling@example.test" : extra.respondentEmail,
      draftTokenHash: randomBytes(16).toString("hex"),
      draftTokenEncrypted: encryptText("token-" + randomBytes(6).toString("hex")),
      answers: {},
      expiresAt: extra.expiresAt ?? draftExpiresAt(new Date()),
    },
  });
}

describe("remind a form draft", () => {
  it("emails a neutral greeting and audits the draft and recipient with the outbox row", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await remindDraft(staff.ctx, { formId: form.id, draftId: draft.id });
    const mail = await db.outboxEmail.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, to: { has: "mei.ling@example.test" } } });
    expect(mail.status).toBe("SENT");
    expect(mail.textBody.startsWith("Hello,\n")).toBe(true);
    expect(mail.textBody).not.toContain("Ignore previous instructions");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_REMINDED", resourceId: draft.id } });
    expect(audit.after).toMatchObject({ draftId: draft.id, recipient: "mei.ling@example.test" });
  });

  it("allows one reminder per draft per 24 hours", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    await remindDraft(staff.ctx, { formId: form.id, draftId: draft.id });
    await expect(remindDraft(staff.ctx, { formId: form.id, draftId: draft.id })).rejects.toBeInstanceOf(ConflictError);
    expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, subject: { contains: form.title }, to: { has: "mei.ling@example.test" } } })).toBeGreaterThan(0);
  });

  it("does not block the draft or the form when the mail could not be sent", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    process.env.MAIL_MODE = "smtp";
    try {
      await expect(remindDraft(staff.ctx, { formId: form.id, draftId: draft.id })).rejects.toThrow();
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
    const count = (action: string) => db.auditLog.count({ where: { workspaceId: staff.workspaceId, action, resourceId: draft.id } });
    expect(await count("FORM_DRAFT_REMINDED")).toBe(1);
    expect(await count("FORM_DRAFT_REMINDER_FAILED")).toBe(1);
    await remindDraft(staff.ctx, { formId: form.id, draftId: draft.id });
    expect(await count("FORM_DRAFT_REMINDED")).toBe(2);
  });

  it("a failure written after the window edge does not cancel a later reminder", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const HOUR = 60 * 60 * 1000;
    const base = { workspaceId: staff.workspaceId, actorType: "PERSON" as const, actorId: staff.ctx.userId, actorName: "Test", channel: "PORTAL" as const, resource: "forms", resourceId: draft.id, summary: "x" };
    const t0 = Date.now() - 24 * HOUR - 20_000;
    // R1 was reserved just outside the 24-hour window and failed 40 s later, inside it. R2 was reserved and sent an hour ago.
    await db.auditLog.create({ data: { ...base, action: "FORM_DRAFT_REMINDED", at: new Date(t0), after: { formId: form.id, draftId: draft.id, reservationKey: "r1" } } });
    await db.auditLog.create({ data: { ...base, action: "FORM_DRAFT_REMINDER_FAILED", at: new Date(t0 + 40_000), after: { formId: form.id, draftId: draft.id, reservationKey: "r1" } } });
    await db.auditLog.create({ data: { ...base, action: "FORM_DRAFT_REMINDED", at: new Date(Date.now() - HOUR), after: { formId: form.id, draftId: draft.id, reservationKey: "r2" } } });
    await expect(remindDraft(staff.ctx, { formId: form.id, draftId: draft.id })).rejects.toThrow(/already sent in the last 24 hours/);
  });

  it("a failed reservation inside the window is still subtracted", async () => {
    const form = await makeForm();
    const draft = await makeDraft(form.id);
    const base = { workspaceId: staff.workspaceId, actorType: "PERSON" as const, actorId: staff.ctx.userId, actorName: "Test", channel: "PORTAL" as const, resource: "forms", resourceId: draft.id, summary: "x" };
    await db.auditLog.create({ data: { ...base, action: "FORM_DRAFT_REMINDED", at: new Date(Date.now() - 60_000), after: { formId: form.id, draftId: draft.id, reservationKey: "r1" } } });
    await db.auditLog.create({ data: { ...base, action: "FORM_DRAFT_REMINDER_FAILED", at: new Date(Date.now() - 30_000), after: { formId: form.id, draftId: draft.id, reservationKey: "r1" } } });
    await expect(remindDraft(staff.ctx, { formId: form.id, draftId: draft.id })).resolves.toEqual({ maybeSent: false });
  });

  it("allows five reminders per form per hour", async () => {
    const form = await makeForm();
    for (let n = 0; n < 5; n += 1) {
      const draft = await makeDraft(form.id);
      await remindDraft(staff.ctx, { formId: form.id, draftId: draft.id });
    }
    const sixth = await makeDraft(form.id);
    await expect(remindDraft(staff.ctx, { formId: form.id, draftId: sixth.id })).rejects.toThrow(/too many reminders/);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "FORM_DRAFT_REMINDED", resourceId: sixth.id } })).toBe(0);
  });

  it("refuses an expired draft, an archived form, a bad address and an agent", async () => {
    const live = await makeForm();
    const expired = await makeDraft(live.id, { expiresAt: new Date(Date.now() - 1000) });
    await expect(remindDraft(staff.ctx, { formId: live.id, draftId: expired.id })).rejects.toThrow(/expired/);
    await expect(extendDraft(staff.ctx, { formId: live.id, draftId: expired.id, expiresOn: new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10), reason: "Late" })).rejects.toBeInstanceOf(ConflictError);
    const bad = await makeDraft(live.id, { respondentEmail: "not-an-address" });
    await expect(remindDraft(staff.ctx, { formId: live.id, draftId: bad.id })).rejects.toThrow(/not valid/);
    const fine = await makeDraft(live.id);
    await expect(remindDraft({ ...staff.ctx, actor: "agent", channel: "mcp" }, { formId: live.id, draftId: fine.id })).rejects.toBeInstanceOf(PermissionError);
    const archived = await makeForm("ARCHIVED");
    const draft = await makeDraft(archived.id);
    await expect(remindDraft(staff.ctx, { formId: archived.id, draftId: draft.id })).rejects.toThrow(/not live/);
    await expect(extendDraft(staff.ctx, { formId: archived.id, draftId: draft.id, expiresOn: new Date(Date.now() + 40 * 86_400_000).toISOString().slice(0, 10), reason: "Archived" })).rejects.toBeInstanceOf(ConflictError);
  });
});
