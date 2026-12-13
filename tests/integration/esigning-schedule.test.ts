import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PDFDocument } from "pdf-lib";
import type { Ctx } from "@/lib/ctx/types";
import { db } from "@/lib/db/client";
import { getScopedDb } from "@/lib/db/scoped";
import { PermissionError } from "@/lib/errors";
import { esigningExpiryJob } from "@/lib/jobs/jobs/esigning-expiry";
import { addEnvelopeDocument } from "@/server/esigning/add-envelope-document";
import { createEnvelopeDraft } from "@/server/esigning/create-envelope-draft";
import { loadNextReminder } from "@/server/esigning/load-next-reminder";
import { sendEnvelope } from "@/server/esigning/send-envelope";
import { setEnvelopeDelivery } from "@/server/esigning/set-envelope-delivery";
import { setEnvelopeFields } from "@/server/esigning/set-envelope-fields";
import { setEnvelopeRecipients } from "@/server/esigning/set-envelope-recipients";
import { setEnvelopeSchedule } from "@/server/esigning/set-envelope-schedule";
import { loadReminderHistory } from "@/server/esigning/public/load-reminder-history";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

// Runs right after the expiry job has read what is due, so a test can change a date between that read and the job's write.
// The job runs for this file's workspace only.
const race = vi.hoisted(() => ({
  workspaceId: "",
  afterDueRead: null as null | (() => Promise<unknown>),
  afterLoad: null as null | (() => Promise<unknown>),
}));
// Runs right after the service has read the envelope and before it writes, when a test sets afterLoad.
vi.mock("@/server/esigning/load-envelope", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/server/esigning/load-envelope")>();
  return {
    loadEnvelope: async (...args: Parameters<typeof real.loadEnvelope>) => {
      const envelope = await real.loadEnvelope(...args);
      await race.afterLoad?.();
      return envelope;
    },
  };
});
vi.mock("@/lib/workspace/list-active-workspace-ids", () => ({ listActiveWorkspaceIds: async () => [race.workspaceId] }));
vi.mock("@/lib/db/scoped", async (importOriginal) => {
  const real = await importOriginal<typeof import("@/lib/db/scoped")>();
  return {
    ...real,
    getScopedDb: (ctx: Ctx) => {
      const scoped = real.getScopedDb(ctx);
      if (!race.afterDueRead) return scoped;
      return new Proxy(scoped, {
        get(target, property) {
          if (property === "esigningEnvelope") {
            return {
              updateMany: target.esigningEnvelope.updateMany.bind(target.esigningEnvelope),
              findFirst: target.esigningEnvelope.findFirst.bind(target.esigningEnvelope),
              findMany: async (args: Parameters<typeof target.esigningEnvelope.findMany>[0]) => {
                const rows = await target.esigningEnvelope.findMany(args);
                if (args?.where?.expiresAt) await race.afterDueRead?.();
                return rows;
              },
            };
          }
          const value = Reflect.get(target, property);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    },
  };
});

// Changing the expiry and reminders of a sent envelope: what is written, what is refused, and that no mail or link changes.
const GRANTS: ["esigning", "CREATE" | "READ" | "UPDATE" | "APPROVE"][] = [
  ["esigning", "CREATE"], ["esigning", "READ"], ["esigning", "UPDATE"], ["esigning", "APPROVE"],
];
const DAY = 24 * 60 * 60 * 1000;
const MEI = { name: "Mei Ling Tan", email: "mei.ling@kopi.example" };
const ARUN = { name: "Arun Nair", email: "arun.nair@kopi.example" };

let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-schedule", GRANTS);
  race.workspaceId = staff.workspaceId;
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  delete process.env.APP_PUBLIC_URL;
});

// A sent envelope with two parallel signers, delivered by email or as links shared by hand.
async function sentEnvelope(delivery: "EMAIL" | "SHARE_LINK" = "EMAIL") {
  const pdf = await PDFDocument.create();
  pdf.addPage([595, 842]);
  const bytes = await pdf.save();
  const { envelopeId } = await createEnvelopeDraft(staff.ctx, { title: "Share transfer 2026", companyId: staff.company.id });
  const doc = await addEnvelopeDocument(staff.ctx, { envelopeId, source: { kind: "UPLOAD", file: { name: "Share transfer.pdf", bytes } } });
  const set = await setEnvelopeRecipients(staff.ctx, {
    envelopeId,
    signingOrder: "PARALLEL",
    recipients: [MEI, ARUN].map((s) => ({ ...s, type: "SIGNER" as const, documentIds: [doc.envelopeDocumentId] })),
  });
  await setEnvelopeFields(staff.ctx, {
    envelopeId,
    fields: set.recipients.map((r, i) => ({ envelopeDocumentId: doc.envelopeDocumentId, recipientId: r.id, page: 1, x: 0.1, y: 0.1 + i * 0.1, width: 0.3, height: 0.05, type: "SIGNATURE" as const })),
  });
  await setEnvelopeDelivery(staff.ctx, {
    envelopeId, deliveryMethod: delivery, expiresAt: null, remindersEnabled: false, notifySignersOnCompletion: true, copyCcOnCompletion: false, attachCertificate: true, saveToSharePoint: false,
  } as Parameters<typeof setEnvelopeDelivery>[1]);
  await sendEnvelope(staff.ctx, { envelopeId });
  return { envelopeId, recipientIds: set.recipients.map((r) => r.id) };
}

// The expiry set by hand, as an envelope sent with one would have it (the sending path does not take a fixed date).
async function setExpiry(envelopeId: string, expiresAt: Date | null) {
  await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt } });
}

async function correctedChanges(envelopeId: string) {
  const rows = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId, action: "CORRECTED" }, orderBy: { createdAt: "asc" } });
  // Setup writes its own corrections (fields placed, the email); only the schedule's are listed here.
  const schedule = ["expiry_changed", "reminders_changed"];
  return rows.map((row) => (row.metadata as Record<string, unknown>).change).filter((change) => schedule.includes(change as string));
}

async function scheduleAudits(envelopeId: string) {
  return db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_SCHEDULE_CHANGED", resourceId: envelopeId } });
}

async function outboxCount() {
  return db.outboxEmail.count({ where: { workspaceId: staff.workspaceId } });
}

describe("changing the expiry of a live envelope", () => {
  it("+7 days adds exactly seven days, writes one expiry event and one audit row, and sends nothing or touches no link", async () => {
    const { envelopeId, recipientIds } = await sentEnvelope();
    const oldExpiry = new Date(Date.now() + 10 * DAY);
    await setExpiry(envelopeId, oldExpiry);
    const before = await db.esigningEnvelopeRecipient.findMany({ where: { id: { in: recipientIds } }, select: { accessTokenHash: true, sessionVersion: true } });
    const mailBefore = await outboxCount();

    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "days", days: 7 } })).resolves.toEqual({ ok: true, changed: true });

    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    expect(envelope.expiresAt?.getTime()).toBe(oldExpiry.getTime() + 7 * DAY);
    expect(envelope.expiryDays).toBeNull();
    expect(await correctedChanges(envelopeId)).toEqual(["expiry_changed"]);
    expect(await scheduleAudits(envelopeId)).toBe(1);
    const after = await db.esigningEnvelopeRecipient.findMany({ where: { id: { in: recipientIds } }, select: { accessTokenHash: true, sessionVersion: true } });
    expect(after).toEqual(before);
    expect(await outboxCount()).toBe(mailBefore);
  });

  it("a picked date means 23:59 Singapore time that day; an earlier date, a year or more ahead, and a date that does not exist are refused", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 10 * DAY));
    const picked = new Date(Date.now() + 30 * DAY);
    const day = new Date(picked.getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
    await setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "date", date: day } });
    const stored = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    expect(stored.expiresAt?.toISOString()).toBe(day + "T15:59:00.000Z");
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "date", date: day } })).rejects.toThrow("Choose a date later than the current expiry.");
    const far = new Date(Date.now() + 400 * DAY).toISOString().slice(0, 10);
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "date", date: far } })).rejects.toThrow("Choose a date within a year from today.");
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "date", date: "2027-02-31" } })).rejects.toThrow("Enter a date.");
  });

  it("never clears the expiry, and a date can be added to an envelope that never expires", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, null);
    const future = new Date(Date.now() + 20 * DAY).toISOString().slice(0, 10);
    await setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "date", date: future } });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).expiresAt).not.toBeNull();
    await setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "never" } });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).expiresAt).toBeNull();
  });

  it("refuses a draft, a voided envelope, an envelope past its expiry, an agent, a read-only person, and a reminder change on links shared by hand", async () => {
    const draft = await createEnvelopeDraft(staff.ctx, { title: "Still a draft", companyId: staff.company.id });
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId: draft.envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(
      "Only a sent or in-progress envelope can be changed here.",
    );

    const voided = await sentEnvelope();
    await db.esigningEnvelope.update({ where: { id: voided.envelopeId }, data: { status: "VOIDED" } });
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId: voided.envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(
      "Only a sent or in-progress envelope can be changed here.",
    );

    const lapsed = await sentEnvelope();
    await setExpiry(lapsed.envelopeId, new Date(Date.now() - DAY));
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId: lapsed.envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(
      "This envelope has expired, so its links no longer work.",
    );
    const unchanged = await db.esigningEnvelope.findFirstOrThrow({ where: { id: lapsed.envelopeId } });
    expect(unchanged.status).toBe("SENT");

    const live = await sentEnvelope();
    await setExpiry(live.envelopeId, new Date(Date.now() + 10 * DAY));
    await expect(setEnvelopeSchedule({ ...staff.ctx, actor: "agent" }, { envelopeId: live.envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(
      "Agents cannot change envelopes. A person has to do this.",
    );
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const reader = await makeUser({ name: "Arun Nair" });
    await makeMembership(reader.id, staff.workspaceId, role.id);
    const readerCtx: Ctx = personCtx(reader.id, staff.workspaceId, role.id);
    await expect(setEnvelopeSchedule(readerCtx, { envelopeId: live.envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(PermissionError);

    const shared = await sentEnvelope("SHARE_LINK");
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId: shared.envelopeId, reminderEveryDays: 2 })).rejects.toThrow(
      "Manual link: no reminder emails are sent.",
    );
  });
});

describe("removing the expiry of links shared by hand", () => {
  it("is allowed when a reminder before expiry is stored, and is not recorded as a reminder change", async () => {
    const { envelopeId } = await sentEnvelope("SHARE_LINK");
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiresAt: new Date(Date.now() + 10 * DAY), expiryWarningDays: 2 } });
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "never" } })).resolves.toEqual({ ok: true, changed: true });
    expect(await correctedChanges(envelopeId)).toEqual(["expiry_changed"]);
  });
});

describe("the expiry job winning while a change is being saved", () => {
  it("refuses the change and writes nothing, because the envelope is no longer live", async () => {
    const { envelopeId } = await sentEnvelope();
    const expiresAt = new Date(Date.now() + 10 * DAY);
    await setExpiry(envelopeId, expiresAt);
    race.afterLoad = () => db.esigningEnvelope.update({ where: { id: envelopeId }, data: { status: "EXPIRED" } });
    try {
      await expect(setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "days", days: 7 } })).rejects.toThrow(
        "This envelope changed while you were saving.",
      );
    } finally {
      race.afterLoad = null;
    }
    const after = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    expect(after.expiresAt).toEqual(expiresAt);
    expect(await correctedChanges(envelopeId)).toEqual([]);
    expect(await scheduleAudits(envelopeId)).toBe(0);
  });
});

describe("saving an envelope that never expires without changing anything", () => {
  it("leaves a stored reminder before expiry and records nothing", async () => {
    const { envelopeId } = await sentEnvelope();
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { expiryWarningDays: 3 } });
    await expect(setEnvelopeSchedule(staff.ctx, { envelopeId })).resolves.toEqual({ ok: true, changed: false });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).expiryWarningDays).toBe(3);
    expect(await correctedChanges(envelopeId)).toEqual([]);
  });
});

describe("the expiry job", () => {
  it("leaves an envelope open when its date is moved between the job reading it as due and writing", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() - 1000));
    let moved = false;
    race.afterDueRead = async () => {
      moved = true;
      await setExpiry(envelopeId, new Date(Date.now() + 7 * DAY));
    };
    try {
      await esigningExpiryJob({ log: { warn: () => {}, info: () => {}, error: () => {} } } as unknown as Parameters<typeof esigningExpiryJob>[0]);
    } finally {
      race.afterDueRead = null;
    }
    expect(moved).toBe(true);
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } })).status).toBe("SENT");
  });
});

describe("changing the reminders of a live envelope", () => {
  it("writes a reminders change only, and turning reminders on with no limit stores five", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 10 * DAY));
    await setEnvelopeSchedule(staff.ctx, { envelopeId, reminderEveryDays: 2 });
    const envelope = await db.esigningEnvelope.findFirstOrThrow({ where: { id: envelopeId } });
    expect(envelope.reminderFrequencyDays).toBe(2);
    expect(envelope.reminderMaxCount).toBe(5);
    expect(await correctedChanges(envelopeId)).toEqual(["reminders_changed"]);
  });

  it("an unchanged save writes nothing", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 10 * DAY));
    await setEnvelopeSchedule(staff.ctx, { envelopeId, reminderEveryDays: 2 });
    const result = await setEnvelopeSchedule(staff.ctx, { envelopeId, reminderEveryDays: 2 });
    expect(result).toEqual({ ok: true, changed: false });
    expect(await correctedChanges(envelopeId)).toEqual(["reminders_changed"]);
    expect(await scheduleAudits(envelopeId)).toBe(1);
  });

  it("after an expiry change, a signer's expiry reminder no longer counts", async () => {
    const { envelopeId, recipientIds } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 2 * DAY));
    await db.esigningEnvelopeEvent.create({
      data: { workspaceId: staff.workspaceId, envelopeId, recipientId: recipientIds[0]!, action: "EXPIRY_REMINDER_SENT", metadata: { mail: "reminder" } },
    });
    const scoped = getScopedDb(staff.ctx);
    expect((await loadReminderHistory(scoped, [envelopeId])).get(recipientIds[0]!)?.expirySent).toBe(true);
    await setEnvelopeSchedule(staff.ctx, { envelopeId, expiry: { kind: "days", days: 7 } });
    expect((await loadReminderHistory(scoped, [envelopeId])).get(recipientIds[0]!)?.expirySent).toBe(false);
  });
});

describe("the next reminder", () => {
  it("is a daily run at 10:00 Singapore time for an emailed envelope, and nothing for links shared by hand", async () => {
    const { envelopeId } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 10 * DAY));
    await setEnvelopeSchedule(staff.ctx, { envelopeId, reminderEveryDays: 1 });
    const next = await loadNextReminder(staff.ctx, envelopeId);
    expect(next).not.toBeNull();
    expect(next!.getUTCHours()).toBe(2);
    expect(next!.getUTCMinutes()).toBe(0);
    const shared = await sentEnvelope("SHARE_LINK");
    expect(await loadNextReminder(staff.ctx, shared.envelopeId)).toBeNull();
  });

  it("passes over a signer whose stored link cannot be read, and never fails for it", async () => {
    const { envelopeId, recipientIds } = await sentEnvelope();
    await setExpiry(envelopeId, new Date(Date.now() + 10 * DAY));
    await setEnvelopeSchedule(staff.ctx, { envelopeId, reminderEveryDays: 1 });
    const damage = (id: string) => db.esigningEnvelopeRecipient.update({ where: { id }, data: { accessTokenEncrypted: "not-a-readable-value" } });
    await damage(recipientIds[0]!);
    expect(await loadNextReminder(staff.ctx, envelopeId)).not.toBeNull();
    await damage(recipientIds[1]!);
    await expect(loadNextReminder(staff.ctx, envelopeId)).resolves.toBeNull();
  });

  it("promises no further reminder once an unlimited one went unsent because email is not set up, as the job does", async () => {
    const { envelopeId, recipientIds } = await sentEnvelope();
    await db.esigningEnvelope.update({
      where: { id: envelopeId },
      data: { expiresAt: new Date(Date.now() + 10 * DAY), reminderFrequencyDays: 1, reminderMaxCount: null, expiryWarningDays: null },
    });
    expect(await loadNextReminder(staff.ctx, envelopeId)).not.toBeNull();
    for (const recipientId of recipientIds) {
      await db.esigningEnvelopeEvent.create({
        data: { workspaceId: staff.workspaceId, envelopeId, recipientId, action: "REMINDER_SENT", metadata: { mailOff: true } },
      });
    }
    expect(await loadNextReminder(staff.ctx, envelopeId)).toBeNull();
  });
});
