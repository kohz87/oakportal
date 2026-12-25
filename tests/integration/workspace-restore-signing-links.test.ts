import "./load-test-env";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { PermissionAction } from "@/generated/prisma/client";
import { db } from "@/lib/db/client";
import { createWorkspaceBackup } from "@/server/backups/create-workspace-backup";
import { restoreWorkspaceBackup } from "@/server/backups/restore-workspace-backup";
import { encodeRgbaPng } from "@/server/esigning/public/encode-rgba-png";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { loadSigningSession } from "@/server/esigning/public/load-signing-session";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { holdBackupLockMutex } from "./helpers/backup-lock-mutex";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeMembership } from "./helpers/make-membership";
import { makeRole } from "./helpers/make-role";
import { makeUser } from "./helpers/make-user";
import { personCtx } from "./helpers/person-ctx";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { holdFixtureLock } from "../helpers/with-fixture-lock";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";
holdFixtureLock();

// A restore must never open a signing link again on an envelope closed since the backup. Made-up data; no link or token is
// printed, and assertions are on true or false so a failure message never holds one.

const TIMEOUT = 120_000;
const BACKUP: [string, PermissionAction][] = [["backup", "READ"], ["backup", "CREATE"], ["backup", "UPDATE"], ["backup", "DELETE"]];
// A made-up signature: a solid block, enough ink to pass the blank check.
const SIGNATURE = "data:image/png;base64," + Buffer.from(encodeRgbaPng(60, 20, new Uint8Array(60 * 20 * 4).fill(200).map((v, i) => (i % 4 === 3 ? 255 : 30)))).toString("base64");
const workspaces: string[] = [];
let storageDir: string;
let releaseMutex: () => Promise<void>;

beforeAll(async () => {
  releaseMutex = await holdBackupLockMutex();
  storageDir = await mkdtemp(join(tmpdir(), "oakportal-restore-links-"));
  process.env.STORAGE_PATH = storageDir;
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
}, TIMEOUT);

afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  await rm(storageDir, { recursive: true, force: true });
  await releaseMutex();
});

beforeEach(async () => {
  await db.authAttempt.deleteMany({ where: { key: { startsWith: "backup-password:" } } });
});

// A sent envelope with two signers, the first one agreed, in a workspace whose one member may also back up and restore.
async function agreedEnvelope(label: string) {
  const t = await sentSigningEnvelope(label, { requiresAccessCode: false, secondSigner: true });
  workspaces.push(t.staff.workspaceId);
  const role = await makeRole(t.staff.workspaceId, BACKUP);
  const admin = await makeUser({ name: "Priya Nair" });
  await makeMembership(admin.id, t.staff.workspaceId, role.id);
  const adminCtx = personCtx(admin.id, t.staff.workspaceId, role.id);
  const ctx = publicSigningCtx(t.staff.workspaceId, "Signer", t.recipientId);
  await recordConsent(ctx, { envelopeId: t.envelopeId, recipientId: t.recipientId, sessionVersion: await sessionVersionOf(t.recipientId), accessVerified: true, ip: null, userAgent: null, now: new Date() });
  const signer = { envelopeId: t.envelopeId, recipientId: t.recipientId, accessVerified: true, ip: null, userAgent: null };
  return { ...t, ctx, signer, adminCtx };
}

const sign = async (t: Awaited<ReturnType<typeof agreedEnvelope>>) =>
  submitSignature(t.ctx, { ...t.signer, signatureDataUrl: SIGNATURE, inputs: await appliedBoxes(t.signer.recipientId), now: new Date() });

async function restoreBackupTakenBefore(t: Awaited<ReturnType<typeof agreedEnvelope>>, since: () => Promise<unknown>) {
  const backup = await createWorkspaceBackup(t.adminCtx, {});
  await since();
  return restoreWorkspaceBackup(t.adminCtx, { backupId: backup.id, confirm: "RESTORE" });
}

const linkResolves = async (token: string) => (await resolveSigningToken(token)) !== null;

describe("a restore and signing links", () => {
  it("does not reopen the link of a signer who signed and was then voided, when the backup predates the signature", async () => {
    const t = await agreedEnvelope("restore-void");
    const report = await restoreBackupTakenBefore(t, async () => {
      await sign(t);
      await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId });
    });
    expect((await db.esigningEnvelope.findFirstOrThrow({ where: { id: t.envelopeId } })).status).toBe("SENT");
    expect(await linkResolves(t.token)).toBe(false);
    expect(report.notices.join(" ")).toContain("kept the state they have now");
  }, TIMEOUT);

  it.each([
    ["voided", async (t: Awaited<ReturnType<typeof agreedEnvelope>>) => void (await voidEnvelope(t.staff.ctx, { envelopeId: t.envelopeId }))],
    ["expired", async (t: Awaited<ReturnType<typeof agreedEnvelope>>) => void (await db.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "EXPIRED", expiresAt: new Date(Date.now() - 1000) } }))],
  ])("does not open for signing a link whose envelope was %s since the backup", async (label, close) => {
    const t = await agreedEnvelope("restore-" + label);
    await restoreBackupTakenBefore(t, () => close(t));
    expect(await linkResolves(t.token)).toBe(false);
  }, TIMEOUT);

  it("leaves a declining signer's link showing the decline and closes the other signer's", async () => {
    const t = await agreedEnvelope("restore-declined");
    await restoreBackupTakenBefore(t, async () => declineToSign(t.ctx, { ...t.signer, sessionVersion: await sessionVersionOf(t.recipientId), reason: "The price is wrong", now: new Date() }));
    const session = await loadSigningSession(t.ctx, { recipientId: t.recipientId, accessVerified: true, now: new Date() });
    expect(session.state).toBe("declined-by-you");
    expect(await linkResolves(t.otherToken!)).toBe(false);
  }, TIMEOUT);

  it("keeps the working link of an envelope that was never closed", async () => {
    const t = await agreedEnvelope("restore-open");
    await restoreBackupTakenBefore(t, async () => undefined);
    expect(await linkResolves(t.token)).toBe(true);
    expect(await linkResolves(t.otherToken!)).toBe(true);
    await sign(t);
    expect((await db.esigningEnvelopeRecipient.findFirstOrThrow({ where: { id: t.recipientId } })).status).toBe("SIGNED");
  }, TIMEOUT);
});
