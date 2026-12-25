import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { fixRecipientEmail } from "@/server/esigning/fix-recipient-email";
import { getRecipientLink } from "@/server/esigning/get-recipient-link";
import { declineToSign } from "@/server/esigning/public/decline-to-sign";
import { voidEnvelope } from "@/server/esigning/void-envelope";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { makeVaultUser } from "./helpers/make-vault-user";
import { noticeOf } from "./helpers/notice-of";
import { pressSigning } from "./helpers/press-signing";
import { sentFieldEnvelope } from "./helpers/sent-field-envelope";
import { SIGNING_GRANTS, SIGNING_ORIGIN } from "./helpers/signing-constants";
import { tokenFromLink } from "./helpers/token-from-link";
import { waitForLock } from "./helpers/wait-for-lock";
import { sessionVersionOf } from "./helpers/session-version-of";

// A signer declines while staff void the envelope, or correct the signer's email: whichever comes second changes nothing.
let staff: Awaited<ReturnType<typeof makeVaultUser>>;

beforeAll(async () => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
  staff = await makeVaultUser("decline-voided", SIGNING_GRANTS);
});
afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  await deleteTestWorkspace(db, staff.workspaceId);
});

const envelope = () => sentFieldEnvelope(staff, { order: "PARALLEL", documents: [{ name: "ZZ Letter.pdf" }], signers: [{ name: "ZZ Ravi" }], fields: [{ signer: 0, doc: 0, type: "SIGNATURE" }] });

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

// Declines after another transaction changed the envelope under the signing lock and before it is saved, and gives how the decline ended.
async function declineBehind(t: Awaited<ReturnType<typeof envelope>>, change: (tx: Tx) => Promise<unknown>): Promise<unknown> {
  const sessionVersion = await sessionVersionOf(t.signerIds[0]!);
  let declining: Promise<unknown> = Promise.resolve();
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${t.envelopeId}))`;
    await change(tx);
    declining = declineToSign(t.ctxOf(0), { envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, sessionVersion, reason: "ZZ not mine", accessVerified: true, ip: null, userAgent: null, now: new Date() }).then(() => "declined", (err: unknown) => err);
    await waitForLock(tx);
  });
  return declining;
}
const signer = (t: Awaited<ReturnType<typeof envelope>>) => db.esigningEnvelopeRecipient.findUniqueOrThrow({ where: { id: t.signerIds[0]! } });

describe("declining while staff change the envelope", () => {
  it("does nothing on an envelope that was voided first: no status, no event", async () => {
    const t = await envelope();
    const ended = await declineBehind(t, (tx) => tx.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "VOIDED", voidedAt: new Date() } }));
    expect(ended).toBeInstanceOf(ConflictError);
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } })).status).toBe("VOIDED");
    expect(await signer(t)).toMatchObject({ status: "NOTIFIED", declinedAt: null, declineReason: null });
    expect(await db.esigningEnvelopeEvent.count({ where: { envelopeId: t.envelopeId, action: "DECLINED" } })).toBe(0);
  });

  it("does nothing for the new person when the old link declines a moment after the email was corrected", async () => {
    const t = await envelope();
    const ended = await declineBehind(t, (tx) => tx.esigningEnvelopeRecipient.update({ where: { id: t.signerIds[0]! }, data: { email: "zz.right@kopi.example", sessionVersion: { increment: 1 } } }));
    expect(ended).toBeInstanceOf(ConflictError);
    expect((await signer(t)).status).toBe("NOTIFIED");
    expect((await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } })).status).toBe("SENT");
  });

  it("does not sign for the new person when the old link signs a moment after the email was corrected", async () => {
    const t = await envelope();
    await t.consent(0);
    let signing: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${t.envelopeId}))`;
      // The new person has agreed already, so only the version of the page tells the two apart.
      await tx.esigningEnvelopeRecipient.update({ where: { id: t.signerIds[0]! }, data: { email: "zz.right@kopi.example", sessionVersion: { increment: 1 } } });
      signing = t.sign(0).then(() => "signed", (err: unknown) => err);
      await waitForLock(tx);
    });
    expect(await signing).toBeInstanceOf(ConflictError);
    expect((await signer(t)).status).toBe("NOTIFIED");
  });

  it("does not sign for somebody whose agreement was cleared a moment before", async () => {
    const t = await envelope();
    await t.consent(0);
    let signing: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${t.envelopeId}))`;
      await tx.esigningEnvelopeRecipient.update({ where: { id: t.signerIds[0]! }, data: { consentedAt: null } });
      signing = t.sign(0).then(() => "signed", (err: unknown) => err);
      await waitForLock(tx);
    });
    expect(await signing).toBeInstanceOf(ConflictError);
    expect((await signer(t)).status).toBe("NOTIFIED");
  });

  it.each(["consent", "decline"] as const)("records nothing for the new person when the old page posts its %s a moment after the email was corrected", async (press) => {
    const t = await envelope();
    const { url } = await getRecipientLink(staff.ctx, { envelopeId: t.envelopeId, recipientId: t.signerIds[0]! });
    let answer: Promise<Response> | undefined;
    await db.$transaction(async (tx) => {
      // Not saved yet, so the post still reads the page as it was and then waits for this row.
      await tx.esigningEnvelopeRecipient.update({ where: { id: t.signerIds[0]! }, data: { email: "zz.right@kopi.example", sessionVersion: { increment: 1 } } });
      answer = pressSigning({ token: tokenFromLink(url), cookie: "" }, press, press === "decline" ? { reason: "ZZ not mine" } : {});
      await waitForLock(tx);
    });
    expect(noticeOf(await answer!)).toBe("conflict");
    expect(await signer(t)).toMatchObject({ status: "NOTIFIED", consentedAt: null, declinedAt: null });
  });

  it("does not correct an email on an envelope that was voided a moment before", async () => {
    const t = await envelope();
    const before = await signer(t);
    let fixing: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${t.envelopeId}))`;
      fixing = fixRecipientEmail(staff.ctx, { envelopeId: t.envelopeId, recipientId: t.signerIds[0]!, email: "zz.right@kopi.example" }).then(() => "changed", (err: unknown) => err);
      await waitForLock(tx);
      await tx.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "VOIDED", voidedAt: new Date() } });
    });
    expect(await fixing).toBeInstanceOf(ConflictError);
    const after = await signer(t);
    expect([after.email, after.sessionVersion]).toEqual([before.email, before.sessionVersion]);
  });

  it("voids only after a signing that holds the lock is through, and then refuses", async () => {
    const t = await envelope();
    let voiding: Promise<unknown> = Promise.resolve();
    await db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${t.envelopeId}))`;
      voiding = voidEnvelope(staff.ctx, { envelopeId: t.envelopeId }).then(() => "voided", (err: unknown) => err);
      await waitForLock(tx);
      await tx.esigningEnvelope.update({ where: { id: t.envelopeId }, data: { status: "COMPLETED", completedAt: new Date() } });
    });
    expect(await voiding).toBeInstanceOf(ConflictError);
  });
});
