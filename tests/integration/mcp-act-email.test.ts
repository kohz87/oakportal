import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import type { Ctx } from "@/lib/ctx/types";
import { PermissionError, ValidationError } from "@/lib/errors";
import { runAct } from "@/server/mcp/act/run-act";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { loadTestDb } from "./helpers/test-db";
import { makeVaultUser } from "./helpers/make-vault-user";

import { sendClientEmail } from "@/server/communication/send-client-email";
import { sendClientEmailTool } from "@/server/mcp/tools/send-client-email";
import { sendViaSmtp } from "@/lib/mail/send-via-smtp";

// Mail never leaves the test box: outbox mode, and SMTP is replaced by a mock.
vi.mock("@/lib/mail/send-via-smtp", () => ({ sendViaSmtp: vi.fn() }));
// The failed-delivery tests run in smtp mode with this stand-in, so the mock above decides which mails fail.
vi.mock("@/lib/mail/load-smtp-settings", () => ({ loadSmtpSettings: vi.fn(async () => ({})) }));

const GRANTS: [string, "CREATE" | "READ"][] = [["communication", "CREATE"], ["contacts", "READ"]];

let db: PrismaClient;
let storageDir: string;
let staff: Awaited<ReturnType<typeof makeVaultUser>>;
let other: { id: string };
let mei: string;
let arun: string;
let siti: string;
let deleted: string;
let inactive: string;
let unlinked: string;
let meiEmail: string;

// A made-up contact. Each option makes one way a contact can fail the send.
async function makeContact(companyId: string, fullName: string, opts: { email?: string; linked?: boolean; deleted?: boolean; inactive?: boolean; linkDeleted?: boolean }) {
  const workspaceId = staff.workspaceId;
  const contact = await db.contact.create({
    data: {
      workspaceId,
      fullName,
      firstName: fullName.split(" ")[0],
      lastName: "Test",
      isActive: !opts.inactive,
      deletedAt: opts.deleted ? new Date() : null,
    },
  });
  if (opts.linked !== false) {
    await db.companyContact.create({
      data: { workspaceId, companyId, contactId: contact.id, relationship: "Director", isPrimary: true, deletedAt: opts.linkDeleted ? new Date() : null },
    });
  }
  if (opts.email) {
    await db.contactDetail.create({ data: { workspaceId, contactId: contact.id, detailType: "EMAIL", value: opts.email, isPrimary: true } });
  }
  return contact.id;
}

const agent = (extra: Partial<Ctx> = {}): Ctx => ({ ...staff.ctx, actor: "agent", channel: "mcp", actorName: "Desk helper (agent)", ...extra });

async function counts() {
  const workspaceId = staff.workspaceId;
  return {
    communications: await db.communication.count({ where: { workspaceId } }),
    outbox: await db.outboxEmail.count({ where: { workspaceId } }),
  };
}

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://docs.example.test";
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-act-email-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  staff = await makeVaultUser("act-email", GRANTS);
  other = await db.company.create({ data: { workspaceId: staff.workspaceId, uen: "200000002Z", name: "Harbour Line Pte. Ltd." } });
  meiEmail = "mei.ling@kopilane.example";
  mei = await makeContact(staff.company.id, "Mei Ling Tan", { email: meiEmail });
  arun = await makeContact(staff.company.id, "Arun Nair", {});
  siti = await makeContact(other.id, "Siti Rahman", { email: "siti@harbourline.example" });
  deleted = await makeContact(staff.company.id, "Deleted Person", { email: "deleted@kopilane.example", deleted: true });
  inactive = await makeContact(staff.company.id, "Inactive Person", { email: "inactive@kopilane.example", inactive: true });
  unlinked = await makeContact(staff.company.id, "Unlinked Person", { email: "unlinked@kopilane.example", linkDeleted: true });
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

describe("send_client_email through the act runner", () => {
  it("sends to the contact on file, records it, and audits it as the agent's act", async () => {
    const out = (await runAct(agent(), sendClientEmailTool, {
      companyId: staff.company.id,
      contactIds: [mei],
      subject: "Your filing is due",
      body: "Hello Mei Ling, your filing is due on 15 December.",
      idempotencyKey: "email-key-0001",
    }, "stub-token")) as { communicationId: string; sentTo: number };
    expect(out.sentTo).toBe(1);
    const row = await db.communication.findUniqueOrThrow({ where: { id: out.communicationId } });
    expect(row.channel).toBe("EMAIL_CHANNEL");
    expect(row.direction).toBe("OUTBOUND");
    expect(row.toEmails).toEqual([meiEmail]);
    const outbox = await db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId, to: { has: meiEmail } } });
    expect(outbox).toHaveLength(1);
    expect(outbox[0].status).toBe("SENT");
    expect(outbox[0].textBody).toBe("Hello Mei Ling, your filing is due on 15 December.");
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_SENT", resourceId: row.id } });
    expect(audit.summary.startsWith("By agent")).toBe(true);
  });

  it("with the same key twice, sends once and returns the stored result", async () => {
    const before = await counts();
    const args = {
      companyId: staff.company.id,
      contactIds: [mei],
      subject: "Your filing is due",
      body: "Hello Mei Ling, your filing is due on 15 December.",
      idempotencyKey: "email-key-0001",
    };
    await runAct(agent(), sendClientEmailTool, args, "stub-token");
    expect(await counts()).toEqual(before);
  });
});

describe("an idempotency key is bound to its call", () => {
  it("refuses the same key for a different email and sends nothing", async () => {
    const before = await counts();
    const out = runAct(agent(), sendClientEmailTool, {
      companyId: staff.company.id,
      contactIds: [mei],
      subject: "A different subject",
      body: "Hello Mei Ling, your filing is due on 15 December.",
      idempotencyKey: "email-key-0001",
    }, "stub-token");
    await expect(out).rejects.toThrow("This idempotency key was used for a different call. Use a new key.");
    expect(await counts()).toEqual(before);
  });
});

describe("recipients the server will not email", () => {
  it.each([
    ["a contact with no email on file", [arun]],
    ["a contact linked to another company", [siti]],
    ["a deleted contact", [deleted]],
    ["an inactive contact", [inactive]],
    ["a contact whose link to this company is deleted", [unlinked]],
    ["a good contact mixed with a bad one (all or nothing)", [mei, arun]],
  ])("refuses %s and queues nothing", async (_label, contactIds) => {
    const before = await counts();
    await expect(
      sendClientEmail(agent({ agentAct: "send_client_email" }), { companyId: staff.company.id, contactIds, subject: "Hello", body: "Hello there." }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await counts()).toEqual(before);
  });

  it("refuses more than ten recipients, even when every one is a real linked contact", async () => {
    const contactIds: string[] = [];
    for (let n = 0; n < 11; n += 1) contactIds.push(await makeContact(staff.company.id, "Bulk Person" + n, { email: "bulk" + n + "@kopilane.example" }));
    const before = await counts();
    const call = (ids: string[]) => sendClientEmail(agent({ agentAct: "send_client_email" }), { companyId: staff.company.id, contactIds: ids, subject: "Hello", body: "Hello there." });
    await expect(call(contactIds)).rejects.toBeInstanceOf(ValidationError);
    expect(await counts()).toEqual(before);
    // Ten of the same real contacts pass, so it is the limit that refused eleven.
    expect((await call(contactIds.slice(0, 10))).sentTo).toBe(10);
  });
});

describe("content and callers", () => {
  it("refuses an ID number in the body and queues nothing", async () => {
    const before = await counts();
    await expect(
      sendClientEmail(agent({ agentAct: "send_client_email" }), {
        companyId: staff.company.id,
        contactIds: [mei],
        subject: "Your file",
        body: "Your ID is S1234567D, please check it.",
      }),
    ).rejects.toThrow("Remove ID numbers and secrets from this email before it is sent.");
    expect(await counts()).toEqual(before);
  });

  it("refuses a line break in the subject and queues nothing", async () => {
    const before = await counts();
    await expect(
      sendClientEmail(agent({ agentAct: "send_client_email" }), { companyId: staff.company.id, contactIds: [mei], subject: "Hello\r\nBcc: someone@example.test", body: "Hello there." }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await counts()).toEqual(before);
  });

  it("refuses an ID number in the subject and queues nothing", async () => {
    const before = await counts();
    await expect(
      sendClientEmail(agent({ agentAct: "send_client_email" }), { companyId: staff.company.id, contactIds: [mei], subject: "Your ID S1234567D", body: "Hello there." }),
    ).rejects.toThrow("Remove ID numbers and secrets from this email before it is sent.");
    expect(await counts()).toEqual(before);
  });

  it("refuses an agent without the act, and an agent holding another act tool", async () => {
    const input = { companyId: staff.company.id, contactIds: [mei], subject: "Hello", body: "Hello there." };
    for (const ctx of [agent(), agent({ agentAct: "remind_signers" })]) {
      await expect(sendClientEmail(ctx, input)).rejects.toBeInstanceOf(PermissionError);
    }
  });

  it("a person is not affected by the act rules and can send", async () => {
    const out = await sendClientEmail(staff.ctx, { companyId: staff.company.id, contactIds: [mei], subject: "Hello", body: "Hello there." });
    expect(out.sentTo).toBe(1);
  });

  it("does not take an address from the caller", () => {
    expect(Object.keys(sendClientEmailTool.inputShape).some((key) => /mail|address/i.test(key))).toBe(false);
  });
});


describe("delivery fails after the commit", () => {
  const send = (contactIds: string[]) =>
    sendClientEmail(agent({ agentAct: "send_client_email" }), { companyId: staff.company.id, contactIds, subject: "Failure drill", body: "Hello there." });

  async function inSmtpMode<T>(run: () => Promise<T>): Promise<T> {
    process.env.MAIL_MODE = "smtp";
    try {
      return await run();
    } finally {
      process.env.MAIL_MODE = "outbox";
    }
  }

  it("names who was emailed and who failed, keeps the log, and does not tell the agent to resend to everyone", async () => {
    const second = await makeContact(staff.company.id, "Second Person", { email: "second@kopilane.example" });
    vi.mocked(sendViaSmtp).mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("mailbox down"));
    const out = await inSmtpMode(() => send([mei, second]));
    expect(out.emailedContactIds).toEqual([mei]);
    expect(out.failedContactIds).toEqual([second]);
    expect(out.sentTo).toBe(1);
    expect(out.note).toContain("Do not send it again to everyone");
    expect(out.note).not.toMatch(/new key|outbox|resend/i);
    expect(out.note).toContain("A person must follow up");
    const kept = await db.communication.findUniqueOrThrow({ where: { id: out.communicationId } });
    expect(kept.sentAt).not.toBeNull();
    expect(kept.body.endsWith("Not delivered to: Second Person")).toBe(true);
    const sentRow = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_SENT", resourceId: out.communicationId } });
    expect(sentRow.summary).toContain("Emailed 1 contact(s)");
    const failRow = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_FAILED", resourceId: out.communicationId } });
    expect(failRow.summary).toContain("not delivered to 1 of 2 contact(s): Second Person");
    const rows = await db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId, subject: "Failure drill" }, orderBy: { createdAt: "asc" } });
    expect(rows.map((r) => r.status).sort()).toEqual(["FAILED", "SENT"]);
  });

  it("says plainly when every delivery failed, and still keeps the log and the outbox rows", async () => {
    vi.mocked(sendViaSmtp).mockRejectedValueOnce(new Error("mailbox down"));
    const out = await inSmtpMode(() => send([mei]));
    expect(out.sentTo).toBe(0);
    expect(out.emailedContactIds).toEqual([]);
    expect(out.failedContactIds).toEqual([mei]);
    expect(out.note).toContain("Every delivery failed");
    expect(out.note).toContain("A person must follow up");
    expect(out.note).not.toMatch(/outbox|resend/i);
    // The history must not read as sent: no "Emailed" row, only the failure row, and the record carries the failure line.
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_SENT", resourceId: out.communicationId } })).toBe(0);
    const failRow = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "COMMUNICATION_EMAIL_FAILED", resourceId: out.communicationId } });
    expect(failRow.summary).toContain("not delivered to 1 of 1 contact(s): Mei Ling Tan");
    expect((await db.communication.findUniqueOrThrow({ where: { id: out.communicationId } })).body).toContain("Not delivered to: Mei Ling Tan");
    expect(await db.communication.count({ where: { id: out.communicationId } })).toBe(1);
    expect(await db.outboxEmail.count({ where: { workspaceId: staff.workspaceId, subject: "Failure drill", status: "FAILED" } })).toBeGreaterThan(0);
  });
});
