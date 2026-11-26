import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { PrismaClient } from "@/generated/prisma/client";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { ValidationError } from "@/lib/errors";
import { createTestWorkspace, type TestWorkspace } from "./support/create-test-workspace";
import { deleteTestWorkspace } from "./support/delete-test-workspace";
import { loadTestDb } from "./support/test-db";

vi.mock("@/lib/mail/send-via-smtp", () => ({ sendViaSmtp: vi.fn() }));

const SMTP_SETTINGS = {
  host: "smtp.harbourline.example",
  port: 587,
  secure: false,
  user: "mailer",
  pass: "not-a-real-password",
  fromAddress: "office@harbourline.example",
  fromName: "Harbourline Logistics",
};

let db: PrismaClient;
let sendMail: typeof import("@/lib/mail/send-mail").sendMail;
let sendViaSmtp: ReturnType<typeof vi.fn>;
let storageDir: string;
const created: string[] = [];

async function newWorkspace(label: string): Promise<TestWorkspace> {
  const ws = await createTestWorkspace(db, label);
  created.push(ws.workspaceId);
  return ws;
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-mail-"));
  process.env.STORAGE_PATH = storageDir;
  db = await loadTestDb();
  ({ sendMail } = await import("@/lib/mail/send-mail"));
  ({ sendViaSmtp } = (await import("@/lib/mail/send-via-smtp")) as unknown as { sendViaSmtp: ReturnType<typeof vi.fn> });
});

beforeEach(() => {
  sendViaSmtp.mockReset();
  sendViaSmtp.mockResolvedValue(undefined);
});

afterAll(async () => {
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
});

describe("sendMail in outbox mode", () => {
  it("queues the mail, writes the outbox file and marks the row SENT", async () => {
    process.env.MAIL_MODE = "outbox";
    const ws = await newWorkspace("outbox");

    const result = await sendMail(ws.ctx, {
      to: ["mei.ling.tan@kopilane.example"],
      cc: ["accounts@kopilane.example"],
      subject: "Invoice reminder",
      text: "Hello Mei Ling",
      html: "<p>Hello Mei Ling</p>",
    });

    expect(result).toEqual({ id: expect.any(String), mode: "outbox" });
    const row = await db.outboxEmail.findUniqueOrThrow({ where: { id: result.id } });
    expect(row.workspaceId).toBe(ws.workspaceId);
    expect(row.status).toBe("SENT");
    expect(row.sentAt).not.toBeNull();
    expect(row.to).toEqual(["mei.ling.tan@kopilane.example"]);
    expect(row.cc).toEqual(["accounts@kopilane.example"]);

    const eml = await readFile(join(storageDir, "outbox", result.id + ".txt"), "utf8");
    expect(eml).toContain("Subject: Invoice reminder");
    expect(eml).toContain("text/html");
    expect(sendViaSmtp).not.toHaveBeenCalled();
  });

  it("rejects a message with no recipients before writing anything", async () => {
    process.env.MAIL_MODE = "outbox";
    const ws = await newWorkspace("outbox-invalid");
    await expect(
      sendMail(ws.ctx, { to: [], subject: "No one", text: "Empty" }),
    ).rejects.toBeInstanceOf(ValidationError);
    expect(await db.outboxEmail.count({ where: { workspaceId: ws.workspaceId } })).toBe(0);
  });
});

describe("sendMail in smtp mode", () => {
  it("sends through the default SMTP connector and records SENT", async () => {
    process.env.MAIL_MODE = "smtp";
    const ws = await newWorkspace("smtp-ok");
    await db.connector.create({
      data: {
        workspaceId: ws.workspaceId,
        type: "SMTP",
        name: "Harbourline mail",
        provider: "smtp",
        isDefault: true,
        configEncrypted: encryptText(JSON.stringify(SMTP_SETTINGS)),
      },
    });

    const result = await sendMail(ws.ctx, { to: ["mei.ling.tan@kopilane.example"], subject: "Hi", text: "Hi" });

    expect(result.mode).toBe("smtp");
    expect(sendViaSmtp).toHaveBeenCalledTimes(1);
    expect(sendViaSmtp.mock.calls[0][0]).toMatchObject({ host: "smtp.harbourline.example", port: 587 });
    const row = await db.outboxEmail.findUniqueOrThrow({ where: { id: result.id } });
    expect(row.status).toBe("SENT");
  });

  it("records FAILED and rethrows when the SMTP server refuses", async () => {
    process.env.MAIL_MODE = "smtp";
    const ws = await newWorkspace("smtp-fail");
    await db.connector.create({
      data: {
        workspaceId: ws.workspaceId,
        type: "SMTP",
        name: "Harbourline mail",
        provider: "smtp",
        isDefault: true,
        configEncrypted: encryptText(JSON.stringify(SMTP_SETTINGS)),
      },
    });
    sendViaSmtp.mockRejectedValueOnce(new Error("connection refused"));

    await expect(sendMail(ws.ctx, { to: ["mei.ling.tan@kopilane.example"], subject: "Hi", text: "Hi" })).rejects.toThrow(
      "connection refused",
    );
    const rows = await db.outboxEmail.findMany({ where: { workspaceId: ws.workspaceId } });
    expect(rows).toHaveLength(1);
    expect(rows[0].status).toBe("FAILED");
    expect(rows[0].error).toBe("connection refused");
  });

  it("explains clearly when no SMTP connector exists", async () => {
    process.env.MAIL_MODE = "smtp";
    const ws = await newWorkspace("smtp-missing");
    await expect(sendMail(ws.ctx, { to: ["mei.ling.tan@kopilane.example"], subject: "Hi", text: "Hi" })).rejects.toThrow(
      "SMTP is not set up yet. Add it in Setup › Connectors.",
    );
    expect(sendViaSmtp).not.toHaveBeenCalled();
    expect(await db.outboxEmail.count({ where: { workspaceId: ws.workspaceId, status: "FAILED" } })).toBe(1);
  });
});
