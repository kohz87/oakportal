// The e-signing list's data: the reminder date agrees with the daily job, nothing secret or a name leaks to other callers, the
// sorts by the dates the list shows, and a document a person may not open is listed as blocked. Made-up people and envelopes only.
import "./load-test-env";
import { randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { makeSystemCtx } from "@/lib/ctx/system-ctx";
import { DAY_MS } from "@/lib/time/ms-constants";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { listEnvelopes } from "@/server/esigning/list-envelopes";
import { sendDueSigningReminders } from "@/server/esigning/public/send-due-signing-reminders";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";
import type { EsigningEnvelopeEventAction } from "@/generated/prisma/client";

const TOKEN = encryptText("made-up-token");
const PROBE = "Probe";
let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let job: ReturnType<typeof makeSystemCtx>;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-list-screen-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-list-screen", [
    ["esigning", "CREATE"],
    ["esigning", "READ"],
    ["esigning", "UPDATE"],
    ["vault", "READ"],
  ]);
  job = makeSystemCtx(staff.workspaceId, "Reminder job");
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

interface EnvelopeOptions {
  title: string;
  status?: string;
  deliveryMethod?: string;
  createdAt?: Date;
  expiresAt?: Date | null;
  completedAt?: Date | null;
  voidedAt?: Date | null;
  reminderFrequencyDays?: number | null;
  reminderMaxCount?: number | null;
}

// An envelope in the staff workspace, written directly so each case sets only what it tests.
function makeEnvelope(options: EnvelopeOptions) {
  return db.esigningEnvelope.create({
    data: {
      workspaceId: staff.workspaceId,
      createdById: staff.userId,
      companyId: staff.company.id,
      title: options.title,
      status: (options.status ?? "SENT") as never,
      deliveryMethod: (options.deliveryMethod ?? "EMAIL") as never,
      signingOrder: "PARALLEL",
      certificateId: generateCertificateId(),
      createdAt: options.createdAt,
      expiresAt: options.expiresAt ?? null,
      completedAt: options.completedAt ?? null,
      voidedAt: options.voidedAt ?? null,
      reminderFrequencyDays:
        options.reminderFrequencyDays === undefined
          ? 3
          : options.reminderFrequencyDays,
      reminderMaxCount: options.reminderMaxCount ?? null,
    },
  });
}

function addSigner(
  envelopeId: string,
  name: string,
  status: string,
  updatedAt = new Date(),
) {
  return db.esigningEnvelopeRecipient.create({
    data: {
      workspaceId: staff.workspaceId,
      envelopeId,
      type: "SIGNER",
      name,
      email: name.toLowerCase().replace(/ /g, ".") + "@kopi.example",
      colorTag: "blue",
      signingOrder: 1,
      status: status as never,
      accessTokenEncrypted: TOKEN,
      updatedAt,
    },
  });
}

function addEvent(
  envelopeId: string,
  action: EsigningEnvelopeEventAction,
  createdAt: Date,
) {
  return db.esigningEnvelopeEvent.create({
    data: { workspaceId: staff.workspaceId, envelopeId, action, createdAt },
  });
}

async function countEvents(
  envelopeId: string,
  action: EsigningEnvelopeEventAction,
) {
  return db.esigningEnvelopeEvent.count({ where: { envelopeId, action } });
}

// A stored file row; no bytes are written.
function makeStoredFile() {
  return db.storedFile.create({
    data: {
      workspaceId: staff.workspaceId,
      storageKey: "test/" + randomBytes(6).toString("hex"),
      name: "x.pdf",
      mimeType: "application/pdf",
      sizeBytes: 10,
      sha256: randomBytes(32).toString("hex"),
    },
  });
}

// The listed rows of the given envelopes, in the order the list returns them.
async function listed(
  ids: string[],
  options: {
    followUp?: boolean;
    sort?: { key: string; dir: "asc" | "desc" };
  } = {},
) {
  const result = await listEnvelopes(
    staff.ctx,
    { q: PROBE, ...(options.sort ? { sort: options.sort } : {}) },
    { followUp: options.followUp },
  );
  return result.rows.filter((row) => ids.includes(row.id));
}

describe("e-signing list screen data", () => {
  it("gives the reminder date the daily job then mails on, and no reminder before it", async () => {
    const envelope = await makeEnvelope({
      title: PROBE + " job agreement",
      reminderMaxCount: 2,
    });
    await addSigner(
      envelope.id,
      "Arun Nair",
      "NOTIFIED",
      new Date(Date.now() - 2 * DAY_MS),
    );
    const [row] = await listed([envelope.id], { followUp: true });
    const due = row!.followUp!.nextReminderAt!;
    expect(due).toBeInstanceOf(Date);
    await sendDueSigningReminders(
      job,
      envelope.id,
      new Date(due.getTime() - DAY_MS),
    );
    expect(await countEvents(envelope.id, "REMINDER_SENT")).toBe(0);
    await sendDueSigningReminders(job, envelope.id, due);
    expect(await countEvents(envelope.id, "REMINDER_SENT")).toBe(1);
  });

  it("gives no next reminder once email is off and the schedule has no limit, after the one unsent reminder", async () => {
    const envelope = await makeEnvelope({ title: PROBE + " mail off" });
    await addSigner(
      envelope.id,
      "Mei Ling Tan",
      "NOTIFIED",
      new Date(Date.now() - 4 * DAY_MS),
    );
    const [before] = await listed([envelope.id], { followUp: true });
    const first = before!.followUp!.nextReminderAt!;
    expect(first).toBeInstanceOf(Date);
    await sendDueSigningReminders(job, envelope.id, first);
    expect(await countEvents(envelope.id, "REMINDER_SENT")).toBe(1);
    const [after] = await listed([envelope.id], { followUp: true });
    expect(after!.followUp!.nextReminderAt).toBeNull();
    await sendDueSigningReminders(
      job,
      envelope.id,
      new Date(first.getTime() + 3 * DAY_MS),
    );
    expect(await countEvents(envelope.id, "REMINDER_SENT")).toBe(1);
  });

  it("gives no next reminder for a share-link envelope, or one with only queued signers", async () => {
    const shared = await makeEnvelope({
      title: PROBE + " share link",
      deliveryMethod: "SHARE_LINK",
    });
    await addSigner(
      shared.id,
      "Ken Lim",
      "NOTIFIED",
      new Date(Date.now() - 4 * DAY_MS),
    );
    const queued = await makeEnvelope({ title: PROBE + " queued only" });
    await addSigner(
      queued.id,
      "Priya Nair",
      "QUEUED",
      new Date(Date.now() - 4 * DAY_MS),
    );
    const rows = await listed([shared.id, queued.id], { followUp: true });
    expect(rows.map((row) => row.followUp?.nextReminderAt ?? null)).toEqual([
      null,
      null,
    ]);
  });

  it("never returns a signing token, with or without the option", async () => {
    const envelope = await makeEnvelope({ title: PROBE + " token" });
    await addSigner(
      envelope.id,
      "Siew Ling Ong",
      "NOTIFIED",
      new Date(Date.now() - 4 * DAY_MS),
    );
    const withOption = await listEnvelopes(
      staff.ctx,
      { q: PROBE },
      { followUp: true },
    );
    const without = await listEnvelopes(staff.ctx, { q: PROBE });
    for (const result of [withOption, without]) {
      const json = JSON.stringify(result);
      expect(json).not.toContain("made-up-token");
      expect(json).not.toContain(TOKEN);
    }
  });

  it("keeps the signer names and document names out of the plain list, and gives no follow-up there", async () => {
    const envelope = await makeEnvelope({ title: PROBE + " plain" });
    await addSigner(envelope.id, "Hassan Yusof", "NOTIFIED");
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: staff.workspaceId,
        envelopeId: envelope.id,
        sourceKind: "UPLOAD",
        storedFileId: (await makeStoredFile()).id,
        fileName: "Made-up lease.pdf",
        originalHash: "made-up",
        pageCount: 1,
        sortOrder: 1,
        fileSize: 10,
      },
    });
    const result = await listEnvelopes(staff.ctx, { q: PROBE });
    const json = JSON.stringify(
      result.rows.filter((row) => row.id === envelope.id),
    );
    expect(json).not.toContain("Hassan Yusof");
    expect(json).not.toContain("Made-up lease.pdf");
    expect(result.rows.every((row) => row.followUp === null)).toBe(true);
  });

  it("sorts by last activity newest first, with no activity last; without a sort the newest created come first", async () => {
    const older = await makeEnvelope({
      title: PROBE + " order A",
      createdAt: new Date("2026-11-01T02:00:00Z"),
    });
    await addEvent(older.id, "CREATED", new Date("2026-11-01T02:00:00Z"));
    await addEvent(older.id, "SENT", new Date("2026-12-10T02:00:00Z"));
    const newer = await makeEnvelope({
      title: PROBE + " order B",
      createdAt: new Date("2026-11-05T02:00:00Z"),
    });
    await addEvent(newer.id, "SENT", new Date("2026-12-01T02:00:00Z"));
    const silent = await makeEnvelope({
      title: PROBE + " order C",
      createdAt: new Date("2026-11-08T02:00:00Z"),
    });
    const ids = [older.id, newer.id, silent.id];
    const sorted = async (dir: "asc" | "desc") =>
      (await listed(ids, { sort: { key: "lastActivity", dir } })).map(
        (row) => row.id,
      );
    expect(await sorted("desc")).toEqual([older.id, newer.id, silent.id]);
    expect(await sorted("asc")).toEqual([newer.id, older.id, silent.id]);
    expect((await listed(ids)).map((row) => row.id)).toEqual([
      silent.id,
      newer.id,
      older.id,
    ]);
  });

  it("offers a reminder on every open envelope with a waiting signer, however its links reach them", async () => {
    const emailed = await makeEnvelope({ title: PROBE + " remind mail" });
    const shared = await makeEnvelope({ title: PROBE + " remind shared", status: "IN_PROGRESS", deliveryMethod: "SHARE_LINK" });
    const signedOff = await makeEnvelope({ title: PROBE + " remind signed" });
    await addSigner(emailed.id, "Ken Lim", "NOTIFIED");
    await addSigner(shared.id, "Mei Ling Tan", "VIEWED");
    await addSigner(signedOff.id, "Arun Nair", "SIGNED");
    const canRemind = async (id: string) => (await listed([id], { followUp: true }))[0]!.followUp!.canRemind;
    // Email is not set up (the outbox).
    expect(await canRemind(emailed.id)).toBe(true);
    expect(await canRemind(shared.id)).toBe(true);
    expect(await canRemind(signedOff.id)).toBe(false);
  });

  it("sorts a sent and an in-progress envelope as one status", async () => {
    const sent = await makeEnvelope({
      title: PROBE + " merged sent",
      createdAt: new Date("2026-11-01T02:00:00Z"),
    });
    const running = await makeEnvelope({
      title: PROBE + " merged running",
      status: "IN_PROGRESS",
      createdAt: new Date("2026-11-02T02:00:00Z"),
    });
    const voided = await makeEnvelope({
      title: PROBE + " merged voided",
      status: "VOIDED",
      createdAt: new Date("2026-11-03T02:00:00Z"),
    });
    const ids = [sent.id, running.id, voided.id];
    // "In progress" comes before "Voided"; as one word the two keep the newest first between them.
    expect(
      (await listed(ids, { sort: { key: "status", dir: "asc" } })).map(
        (row) => row.id,
      ),
    ).toEqual([running.id, sent.id, voided.id]);
    const older = await makeEnvelope({
      title: PROBE + " merged sent late",
      createdAt: new Date("2026-11-04T02:00:00Z"),
    });
    expect(
      (
        await listed([...ids, older.id], {
          sort: { key: "status", dir: "asc" },
        })
      ).map((row) => row.id),
    ).toEqual([older.id, running.id, sent.id, voided.id]);
  });

  it("sorts by the sent, declined, completed or voided date the list shows, with a draft last", async () => {
    const completed = await makeEnvelope({
      title: PROBE + " stage completed",
      status: "COMPLETED",
      completedAt: new Date("2026-12-05T02:00:00Z"),
    });
    const voided = await makeEnvelope({
      title: PROBE + " stage voided",
      status: "VOIDED",
      voidedAt: new Date("2026-12-04T02:00:00Z"),
    });
    const declined = await makeEnvelope({
      title: PROBE + " stage declined",
      status: "DECLINED",
    });
    await addEvent(declined.id, "DECLINED", new Date("2026-12-03T02:00:00Z"));
    const sent = await makeEnvelope({ title: PROBE + " stage sent" });
    await addEvent(sent.id, "SENT", new Date("2026-12-02T02:00:00Z"));
    const draft = await makeEnvelope({
      title: PROBE + " stage draft",
      status: "DRAFT",
    });
    const ids = [completed.id, voided.id, declined.id, sent.id, draft.id];
    expect(
      (await listed(ids, { sort: { key: "stageAt", dir: "desc" } })).map(
        (row) => row.id,
      ),
    ).toEqual(ids);
  });

  it("sorts by expiry date soonest first, with no expiry last", async () => {
    const later = await makeEnvelope({
      title: PROBE + " expiry later",
      expiresAt: new Date("2027-01-20T02:00:00Z"),
    });
    const sooner = await makeEnvelope({
      title: PROBE + " expiry sooner",
      expiresAt: new Date("2027-01-10T02:00:00Z"),
    });
    const never = await makeEnvelope({ title: PROBE + " expiry none" });
    // An ended envelope shows no expiry, so its stored date must not place it among the dated rows.
    const ended = await makeEnvelope({
      title: PROBE + " expiry ended",
      status: "COMPLETED",
      expiresAt: new Date("2027-01-01T02:00:00Z"),
      completedAt: new Date("2026-12-01T02:00:00Z"),
    });
    const ids = [later.id, sooner.id, never.id, ended.id];
    for (const [dir, dated] of [["asc", [sooner.id, later.id]], ["desc", [later.id, sooner.id]]] as const) {
      const order = (await listed(ids, { sort: { key: "expiresAt", dir } })).map((row) => row.id);
      expect(order.slice(0, 2)).toEqual(dated);
      expect(order.slice(2).sort()).toEqual([never.id, ended.id].sort());
    }
  });

  it("lists a vault document as blocked for a person who may not read the vault", async () => {
    const file = await makeStoredFile();
    const vault = await db.document.create({
      data: {
        workspaceId: staff.workspaceId,
        fileId: file.id,
        documentType: "PDF",
        originalFileName: "Made-up vault.pdf",
        fileName: "Made-up vault.pdf",
      },
    });
    const envelope = await makeEnvelope({ title: PROBE + " vault source" });
    await db.esigningEnvelopeDocument.create({
      data: {
        workspaceId: staff.workspaceId,
        envelopeId: envelope.id,
        sourceKind: "VAULT",
        vaultDocumentId: vault.id,
        fileName: "Made-up vault.pdf",
        originalHash: "made-up",
        pageCount: 1,
        sortOrder: 1,
        fileSize: 10,
      },
    });
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const reader = await makeUser({ name: "Arun Nair" });
    await makeMembership(reader.id, staff.workspaceId, role.id);
    const readerCtx = personCtx(reader.id, staff.workspaceId, role.id);
    const result = await listEnvelopes(
      readerCtx,
      { q: PROBE },
      { followUp: true },
    );
    const row = result.rows.find((item) => item.id === envelope.id);
    expect(row?.followUp?.documents).toEqual([
      expect.objectContaining({ blocked: "Needs access to the vault" }),
    ]);
  });
});
