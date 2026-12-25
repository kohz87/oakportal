// Who sent an envelope, when that is not the person who created it: the signer's pages and the decline notice name and mail
// the sender, as the signing mails do. Made-up people only. No test prints a signing link or token.
import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { getWorkspaceFirm } from "@/lib/workspace/get-workspace-firm";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { loadSignerNextSteps } from "@/server/esigning/public/load-signer-next-steps";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";
import { sessionVersionOf } from "./helpers/session-version-of";

const mail = vi.hoisted(() => ({ send: vi.fn() }));
vi.mock("@/lib/mail/send-mail", () => ({ sendMail: (...args: unknown[]) => mail.send(...args) }));

const workspaces: string[] = [];
let storageDir: string;

beforeAll(async () => {
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-envelope-sender-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});

beforeEach(() => {
  mail.send.mockReset().mockResolvedValue({ id: "made-up-1", mode: "smtp" });
});

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  delete process.env.APP_PUBLIC_URL;
});

// Mei creates the envelope; a second member sends it, so the envelope's SENT event carries them.
async function sentBySomeoneElse(label: string) {
  const t = await sentSigningEnvelope(label, { requiresAccessCode: false });
  const ws = t.staff.workspaceId;
  workspaces.push(ws);
  const role = await makeRole(ws, SIGNING_GRANTS);
  const user = await makeUser({ name: "Priya Nair" });
  await makeMembership(user.id, ws, role.id);
  await db.esigningEnvelopeEvent.updateMany({ where: { envelopeId: t.envelopeId, action: "SENT", recipientId: null }, data: { actorUserId: user.id } });
  const ctx = publicSigningCtx(ws, "Signer", t.recipientId);
  const ids = { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true };
  mail.send.mockClear();
  return {
    ws,
    envelopeId: t.envelopeId,
    user,
    steps: () => loadSignerNextSteps(ctx, ids),
    decline: async () => declineToSign(ctx, { ...ids, sessionVersion: await sessionVersionOf(t.recipientId), reason: "The price is wrong", ip: null, userAgent: null, now: new Date() }),
  };
}

describe("who sent it, when someone else created the envelope", () => {
  it("names the sender on the signer's pages and mails them the decline notice", async () => {
    const t = await sentBySomeoneElse("sender-active");
    expect((await t.steps()).senderName).toBe("Priya Nair");
    await t.decline();
    expect(mail.send.mock.calls.map((call) => (call[1] as { to: string[] }).to)).toEqual([[t.user.email]]);
  });

  it("never names a sender who is no longer active: the firm is named, and nobody is mailed in their place", async () => {
    const t = await sentBySomeoneElse("sender-inactive");
    await db.user.update({ where: { id: t.user.id }, data: { status: "DISABLED" } });
    expect((await t.steps()).senderName).toBe((await getWorkspaceFirm(t.ws)).name.trim());
    await t.decline();
    expect(mail.send).not.toHaveBeenCalled();
    const events = await db.esigningEnvelopeEvent.findMany({ where: { envelopeId: t.envelopeId, action: "EMAIL_FAILED" } });
    // The trail says why, not just that it did not go.
    expect(events.map((event) => event.metadata)).toEqual([{ mail: "decline", noSender: true }]);
  });
});
