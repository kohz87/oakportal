import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { ConflictError } from "@/lib/errors";
import { completionState } from "@/server/esigning/completion-state";
import { getEnvelope } from "@/server/esigning/get-envelope";
import { finishEnvelopeCompletion } from "@/server/esigning/public/finish-envelope-completion";
import { publicSigningCtx } from "@/server/esigning/public/public-signing-ctx";
import { recordConsent } from "@/server/esigning/public/record-consent";
import { resolveSigningToken } from "@/server/esigning/public/resolve-signing-token";
import { submitSignature } from "@/server/esigning/public/submit-signature";
import { retryEnvelopeCompletion } from "@/server/esigning/retry-envelope-completion";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";
import { appliedBoxes } from "./helpers/applied-boxes";
import { sessionVersionOf } from "./helpers/session-version-of";

const PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAADwAAAAUCAYAAADRA14pAAAAKklEQVR4nO3PAQ0AAAzCMPyb/nVA2mQClgAMuJEMGzbcnWHDhrszDFDlAd9M8hwFonkOAAAAAElFTkSuQmCC";
const workspaces: string[] = [];
// Stands in for Next's "after the response": the tasks are counted, then run at once.
const after = vi.hoisted(() => ({ tasks: 0 }));
vi.mock("@/lib/http/run-after-response", () => ({
  runAfterResponse: async (task: () => Promise<void>) => {
    after.tasks += 1;
    await task();
  },
}));

beforeAll(() => {
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  delete process.env.APP_PUBLIC_URL;
  for (const id of workspaces) await deleteTestWorkspace(db, id);
}, 120_000);

// A signed envelope whose completion run really failed: the document no longer matches what was added when the last signature came in.
async function failedCompletion(label: string) {
  const sent = await sentSigningEnvelope(label, { requiresAccessCode: false });
  workspaces.push(sent.staff.workspaceId);
  const { envelopeId, documentId } = sent;
  const { originalHash } = await db.esigningEnvelopeDocument.findFirstOrThrow({ where: { id: documentId } });
  await db.esigningEnvelopeDocument.update({ where: { id: documentId }, data: { originalHash: "0".repeat(64) } });
  const link = await resolveSigningToken(sent.token);
  if (!link) throw new Error("The signing link did not resolve");
  const signer = publicSigningCtx(link.workspaceId, "Mei Ling Tan", link.recipientId);
  const now = new Date();
  const request = { envelopeId, recipientId: link.recipientId, ip: "203.0.113.7", userAgent: "vitest", now };
  await recordConsent(signer, { ...request, sessionVersion: await sessionVersionOf(link.recipientId) });
  await submitSignature(signer, { ...request, signatureDataUrl: PNG_DATA_URL, inputs: await appliedBoxes(link.recipientId), accessVerified: false });
  await db.esigningEnvelopeDocument.update({ where: { id: documentId }, data: { originalHash } });
  return { ...sent, ctx: sent.staff.ctx };
}

const envelopeRow = (id: string) => db.esigningEnvelope.findFirstOrThrow({ where: { id } });
const completionMails = async (ctx: Parameters<typeof getEnvelope>[0], envelopeId: string) =>
  (await getEnvelope(ctx, { envelopeId })).events.filter((event) => event.mail === "completion").map((event) => event.action);

describe("Try again after a failed completion", () => {
  it("makes the files, mails and audits, even once the automatic tries are used up", async () => {
    const { ctx, envelopeId, staff } = await failedCompletion("retry-recovers");
    const failed = await getEnvelope(ctx, { envelopeId });
    expect(completionState(failed, new Date())).toMatchObject({ kind: "failed", reason: "Share transfer.pdf has changed since it was added to the envelope." });
    expect(failed.artifacts).toEqual([]);
    expect(await completionMails(ctx, envelopeId)).toEqual([]);
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { pdfGenerationAttempts: 5 } });

    after.tasks = 0;
    expect(await retryEnvelopeCompletion(ctx, { envelopeId })).toEqual({ outcome: "done" });
    // Staff do not wait for the mails either.
    expect(after.tasks).toBe(1);

    const row = await envelopeRow(envelopeId);
    expect(row).toMatchObject({ pdfGenerationStatus: "COMPLETED", pdfGenerationAttempts: 6 });
    expect(row.currentArtifactVersion).not.toBeNull();
    const artifacts = await db.esigningIssuedArtifact.findMany({ where: { envelopeId } });
    expect(artifacts.map((artifact) => artifact.kind).sort()).toEqual(["CERTIFICATE", "DOCUMENT_WITH_CERTIFICATE", "SIGNED_DOCUMENT"]);
    // Mail only reaches the local outbox here, so the outcome is "not emailed".
    // The signer and the sender, once each.
    expect(await completionMails(ctx, envelopeId)).toEqual(["EMAIL_FAILED", "EMAIL_FAILED"]);
    const audit = await db.auditLog.findFirstOrThrow({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_COMPLETION_RETRIED" } });
    expect(audit.summary).toMatch(/: made$/);
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: "ESIGNING_COMPLETION_RETRY_STARTED" } })).toBe(1);
    await expect(retryEnvelopeCompletion(ctx, { envelopeId })).rejects.toThrow(ConflictError);

    // Neither the refused retry nor another run (what the background job starts) mails anyone a second time.
    expect(await finishEnvelopeCompletion(ctx, envelopeId)).toBe("skipped");
    const mails = await db.outboxEmail.findMany({ where: { workspaceId: staff.workspaceId, subject: { startsWith: "Completed: " } } });
    const addresses = mails.flatMap((mail) => mail.to.map((to) => to.toLowerCase()));
    expect(addresses).toHaveLength(2);
    expect(new Set(addresses).size).toBe(2);
  });

  it("is refused while another run holds a fresh claim", async () => {
    const { ctx, envelopeId, staff } = await failedCompletion("retry-claimed");
    await db.esigningEnvelope.update({ where: { id: envelopeId }, data: { pdfGenerationStatus: "PROCESSING", pdfGenerationClaimedAt: new Date() } });
    await expect(retryEnvelopeCompletion(ctx, { envelopeId })).rejects.toThrow(ConflictError);
    expect(await db.esigningIssuedArtifact.count({ where: { envelopeId } })).toBe(0);
    expect(await envelopeRow(envelopeId)).toMatchObject({ pdfGenerationStatus: "PROCESSING", pdfGenerationAttempts: 1 });
    // Refused before anything is tried, so there is no attempt to audit.
    expect(await db.auditLog.count({ where: { workspaceId: staff.workspaceId, action: { startsWith: "ESIGNING_COMPLETION_RETR" } } })).toBe(0);
  });
});
