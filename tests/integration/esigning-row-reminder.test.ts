// What the list's Remind dialog is told: who would be emailed, why nobody is, and whose link staff can copy. Made-up people only.
import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { encryptText } from "@/lib/crypto/encrypt-text";
import { db } from "@/lib/db/client";
import { generateCertificateId } from "@/server/esigning/generate-certificate-id";
import { previewRowReminder } from "@/server/esigning/preview-row-reminder";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { makeVaultUser } from "./helpers/make-vault-user";
import { personCtx } from "./helpers/person-ctx";

const TOKEN = encryptText("made-up-token");
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
  staff = await makeVaultUser("esign-row-reminder", [["esigning", "READ"], ["esigning", "UPDATE"]]);
});

afterAll(async () => {
  await deleteTestWorkspace(db, staff.workspaceId);
  delete process.env.APP_PUBLIC_URL;
});

function makeEnvelope(title: string, deliveryMethod = "EMAIL") {
  return db.esigningEnvelope.create({
    data: {
      workspaceId: staff.workspaceId, createdById: staff.userId, companyId: staff.company.id, title, status: "SENT",
      deliveryMethod: deliveryMethod as never, signingOrder: "PARALLEL", certificateId: generateCertificateId(),
    },
  });
}

function addSigner(envelopeId: string, name: string, status: string) {
  return db.esigningEnvelopeRecipient.create({
    data: {
      workspaceId: staff.workspaceId, envelopeId, type: "SIGNER", name, email: name.toLowerCase().replace(/ /g, ".") + "@kopi.example",
      colorTag: "blue", signingOrder: 1, status: status as never, accessTokenEncrypted: TOKEN,
    },
  });
}

// SMTP counts as set up; previewing sends nothing and calls no server.
async function preview(envelopeId: string, mailMode: "smtp" | "outbox" = "outbox", ctx = staff.ctx) {
  process.env.MAIL_MODE = mailMode;
  try {
    return await previewRowReminder(ctx, { envelopeId });
  } finally {
    process.env.MAIL_MODE = "outbox";
  }
}

describe("what the Remind dialog shows", () => {
  it("says staff share the links, and offers each waiting signer's link without showing it", async () => {
    const envelope = await makeEnvelope("Dialog shared", "SHARE_LINK");
    const waiting = await addSigner(envelope.id, "Ken Lim", "NOTIFIED");
    await addSigner(envelope.id, "Arun Nair", "SIGNED");
    const plan = await preview(envelope.id, "smtp");
    expect(plan.send).toEqual([]);
    expect(plan.notice).toBe("You share the links for this envelope, so no email goes out.");
    expect(plan.others).toEqual([{ id: waiting.id, name: "Ken Lim", reason: null, nextAt: null, canCopy: true }]);
    expect(JSON.stringify(plan)).not.toContain("made-up-token");
    expect(JSON.stringify(plan)).not.toContain(TOKEN);
  });

  it("says email is not set up, and offers the links instead", async () => {
    const envelope = await makeEnvelope("Dialog mail off");
    await addSigner(envelope.id, "Ken Lim", "NOTIFIED");
    const plan = await preview(envelope.id);
    expect(plan.send).toEqual([]);
    expect(plan.notice).toBe("Email is not set up here, so no email goes out.");
    expect(plan.others.map((entry) => [entry.name, entry.canCopy])).toEqual([["Ken Lim", true]]);
  });

  it("emails who it can, and says why not for the rest; a queued signer has no link to copy", async () => {
    const envelope = await makeEnvelope("Dialog email");
    await addSigner(envelope.id, "Ken Lim", "NOTIFIED");
    const noAddress = await addSigner(envelope.id, "Mei Ling Tan", "VIEWED");
    await db.esigningEnvelopeRecipient.update({ where: { id: noAddress.id }, data: { email: null } });
    const queued = await addSigner(envelope.id, "Arun Nair", "QUEUED");
    await db.esigningEnvelopeRecipient.update({ where: { id: queued.id }, data: { accessTokenEncrypted: null } });
    const plan = await preview(envelope.id, "smtp");
    expect(plan.notice).toBeNull();
    expect(plan.send.map((entry) => entry.name)).toEqual(["Ken Lim"]);
    expect(plan.others.map((entry) => [entry.name, entry.canCopy])).toEqual([["Mei Ling Tan", true], ["Arun Nair", false]]);
    expect(plan.others[0]!.reason).toBe("No email address");
  });

  it("says there is no public address when there is none, and offers no link", async () => {
    const envelope = await makeEnvelope("Dialog no address", "SHARE_LINK");
    await addSigner(envelope.id, "Ken Lim", "NOTIFIED");
    delete process.env.APP_PUBLIC_URL;
    const appUrl = process.env.APP_URL;
    delete process.env.APP_URL;
    try {
      const plan = await preview(envelope.id);
      expect(plan.notice).toContain("no link can be copied");
      expect(plan.others.map((entry) => entry.canCopy)).toEqual([false]);
    } finally {
      process.env.APP_PUBLIC_URL = "https://sign.kopi.example";
      if (appUrl !== undefined) process.env.APP_URL = appUrl;
    }
  });

  it("is refused to someone who may only read", async () => {
    const envelope = await makeEnvelope("Dialog reader");
    await addSigner(envelope.id, "Ken Lim", "NOTIFIED");
    const role = await makeRole(staff.workspaceId, [["esigning", "READ"]]);
    const user = await makeUser();
    await makeMembership(user.id, staff.workspaceId, role.id);
    await expect(preview(envelope.id, "outbox", personCtx(user.id, staff.workspaceId, role.id))).rejects.toThrow(/permission/i);
  });
});
