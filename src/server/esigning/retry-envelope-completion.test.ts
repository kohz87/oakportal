import { beforeEach, describe, expect, it, vi } from "vitest";
import { ConflictError } from "@/lib/errors";

const h = vi.hoisted(() => ({
  requirePermission: vi.fn(),
  loadEnvelope: vi.fn(),
  finish: vi.fn(),
  audit: vi.fn(),
  tx: {},
}));

vi.mock("@/lib/permissions/require-permission", () => ({ requirePermission: h.requirePermission }));
vi.mock("./load-envelope", () => ({ loadEnvelope: h.loadEnvelope }));
vi.mock("./public/finish-envelope-completion", () => ({ finishEnvelopeCompletion: h.finish }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: h.audit }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ $transaction: async (fn: (tx: unknown) => Promise<unknown>) => fn(h.tx) }),
}));

import { retryEnvelopeCompletion } from "./retry-envelope-completion";

const ENVELOPE_ID = "11111111-1111-4111-8111-111111111111";
const ctx = { workspaceId: "w1", userId: "u1", roleId: null, actor: "person", channel: "web", actorName: "Ann Lee" } as never;
const failedEnvelope = {
  id: ENVELOPE_ID,
  title: "Deed",
  status: "COMPLETED",
  completedAt: new Date("2026-12-11T00:00:00Z"),
  pdfGenerationStatus: "FAILED",
  pdfGenerationAttempts: 5,
  pdfGenerationClaimedAt: null,
  pdfGenerationError: "ENOENT /srv/x/y",
};

beforeEach(() => {
  h.requirePermission.mockReset().mockResolvedValue(undefined);
  h.loadEnvelope.mockReset().mockResolvedValue(failedEnvelope);
  h.finish.mockReset().mockResolvedValue("done");
  h.audit.mockReset().mockResolvedValue(undefined);
});

describe("retryEnvelopeCompletion", () => {
  it("is refused without edit rights, and nothing is made", async () => {
    h.requirePermission.mockRejectedValueOnce(new Error("no permission"));
    await expect(retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID })).rejects.toThrow("no permission");
    expect(h.finish).not.toHaveBeenCalled();
  });

  it("refuses a draft, and a completed envelope whose files are ready", async () => {
    h.loadEnvelope.mockResolvedValueOnce({ ...failedEnvelope, status: "DRAFT", pdfGenerationStatus: null });
    await expect(retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID })).rejects.toThrow(ConflictError);
    h.loadEnvelope.mockResolvedValueOnce({ ...failedEnvelope, pdfGenerationStatus: "COMPLETED" });
    await expect(retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID })).rejects.toThrow("There is nothing to try again for this envelope.");
    expect(h.finish).not.toHaveBeenCalled();
  });

  it("makes the files after the automatic tries are used up, through a system context, and audits it", async () => {
    const outcome = await retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID });
    expect(outcome).toEqual({ outcome: "done" });
    expect(h.requirePermission).toHaveBeenCalledWith(ctx, "esigning", "update");
    expect(h.finish).toHaveBeenCalledTimes(1);
    expect(h.finish.mock.calls[0]![0]).toMatchObject({ workspaceId: "w1", actor: "system" });
    expect(h.finish.mock.calls[0]![1]).toBe(ENVELOPE_ID);
    expect(h.audit).toHaveBeenCalledWith(
      h.tx,
      ctx,
      expect.objectContaining({ action: "ESIGNING_COMPLETION_RETRIED", summary: "Tried again to make the signed files of Deed: made" }),
    );
  });

  it("records who asked before the run, so a run that is cut off still has an entry", async () => {
    h.finish.mockImplementationOnce(async () => {
      expect(h.audit).toHaveBeenCalledTimes(1);
      throw new Error("the process stopped");
    });
    await expect(retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID })).rejects.toThrow("the process stopped");
    expect(h.audit.mock.calls.map((call) => call[2])).toEqual([
      expect.objectContaining({ action: "ESIGNING_COMPLETION_RETRY_STARTED", resourceId: ENVELOPE_ID, summary: "Started to make the signed files of Deed again" }),
    ]);
  });

  it("reports a failed try in plain words, and audits that it failed again", async () => {
    h.finish.mockResolvedValueOnce("failed");
    h.loadEnvelope.mockResolvedValueOnce(failedEnvelope).mockResolvedValueOnce({
      ...failedEnvelope,
      pdfGenerationError: "SOURCE_DIGEST_MISMATCH: Deed.pdf has changed since it was added to the envelope.",
    });
    const outcome = await retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID });
    expect(outcome).toEqual({ outcome: "failed", reason: "Deed.pdf has changed since it was added to the envelope." });
    expect(h.audit).toHaveBeenCalledWith(expect.anything(), ctx, expect.objectContaining({ summary: "Tried again to make the signed files of Deed: failed again" }));
  });

  it("refuses when another run already holds the claim, so two runs never overlap", async () => {
    h.finish.mockResolvedValueOnce("skipped");
    await expect(retryEnvelopeCompletion(ctx, { envelopeId: ENVELOPE_ID })).rejects.toThrow("The files are already being made.");
    expect(h.audit).toHaveBeenCalledWith(expect.anything(), ctx, expect.objectContaining({ summary: "Tried again to make the signed files of Deed: already being made" }));
  });
});
