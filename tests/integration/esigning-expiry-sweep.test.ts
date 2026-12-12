import "./load-test-env";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db/client";
import { esigningExpiryJob } from "@/lib/jobs/jobs/esigning-expiry";
import { deleteTestWorkspace } from "./helpers/delete-test-workspace";
import { sentSigningEnvelope } from "./helpers/sent-signing-envelope";
import { SIGNING_ORIGIN } from "./helpers/signing-constants";

// Cleaning up old draft pictures is housekeeping: when it fails, the job still retries the completions that need it.
vi.mock("@/server/esigning/public/sweep-draft-files", () => ({
  sweepDraftFiles: vi.fn(async () => {
    throw new Error("storage is unavailable");
  }),
}));

const workspaces: string[] = [];

beforeAll(() => {
  process.env.MAIL_MODE = "outbox";
  process.env.ENCRYPTION_KEY ??= "ab".repeat(32);
  process.env.APP_PUBLIC_URL = SIGNING_ORIGIN;
});
afterAll(async () => {
  for (const id of workspaces) await deleteTestWorkspace(db, id);
  delete process.env.APP_PUBLIC_URL;
});

describe("the expiry job when the draft sweep fails", () => {
  it("still retries a failed completion", async () => {
    const t = await sentSigningEnvelope("sweep-fails", { requiresAccessCode: false });
    workspaces.push(t.staff.workspaceId);
    await db.esigningEnvelope.update({
      where: { id: t.envelopeId },
      data: { status: "COMPLETED", completedAt: new Date(), pdfGenerationStatus: "FAILED", pdfGenerationAttempts: 1 },
    });
    await esigningExpiryJob({ log: { warn: () => {}, info: () => {}, error: () => {} } } as unknown as Parameters<typeof esigningExpiryJob>[0]);
    const after = await db.esigningEnvelope.findUniqueOrThrow({ where: { id: t.envelopeId } });
    expect(after.pdfGenerationAttempts).toBe(2);
  }, 120_000);
});
