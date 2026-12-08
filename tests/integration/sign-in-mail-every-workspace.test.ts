import "./load-test-env";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { clearSignInMailCache } from "@/lib/mail/clear-sign-in-mail-cache";
import { readSignInMailOn } from "@/lib/mail/read-sign-in-mail-on";
import { createTestWorkspace } from "./helpers/create-test-workspace";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";

// The sign-in pages say "Check your email" only when every active workspace would really send a reset mail: a person who belongs only to
// a workspace without Microsoft 365 sending must not be told a mail is on its way because another workspace sends.
const savedMode = process.env.MAIL_MODE;
const created: string[] = [];
let withoutSending = "";
let withSending = "";

async function addSending(workspaceId: string) {
  await db.connector.create({
    data: {
      workspaceId, type: "SHAREPOINT", name: "Microsoft 365", provider: "microsoft-365", isDefault: true,
      configEncrypted: encryptText(JSON.stringify({ tenantId: "tenant-made-up", clientId: "client-made-up", clientSecret: "m365-secret-made-up", mailbox: "office@firm.example", sendMail: true })),
    },
  });
}

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  const a = await createTestWorkspace(db, "signin-a");
  const b = await createTestWorkspace(db, "signin-b");
  created.push(a.workspaceId, b.workspaceId);
  withoutSending = a.workspaceId;
  withSending = b.workspaceId;
  await addSending(withSending);
  delete process.env.MAIL_MODE;
});
afterEach(() => {
  vi.restoreAllMocks();
  clearSignInMailCache();
});
afterAll(async () => {
  if (savedMode === undefined) delete process.env.MAIL_MODE;
  else process.env.MAIL_MODE = savedMode;
  for (const id of created) await deleteTestWorkspace(db, id);
  await db.$disconnect();
});

const listOnly = (...ids: string[]) => vi.spyOn(db.workspace, "findMany").mockResolvedValue(ids.map((id) => ({ id })) as never);

describe("readSignInMailOn with MAIL_MODE unset", () => {
  it("is off while any active workspace does not send through Microsoft 365", async () => {
    listOnly(withoutSending, withSending);
    expect(await readSignInMailOn()).toBe(false);
  });

  it("is on when every active workspace sends through Microsoft 365", async () => {
    listOnly(withSending);
    expect(await readSignInMailOn()).toBe(true);
  });

  it("is off when there is no active workspace", async () => {
    listOnly();
    expect(await readSignInMailOn()).toBe(false);
  });
});
