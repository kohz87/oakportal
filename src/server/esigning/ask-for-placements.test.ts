import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ctx } from "@/lib/ctx/types";

const mocks = vi.hoisted(() => ({
  complete: vi.fn(),
  getEnvelopeDocumentFile: vi.fn(),
  readPageLines: vi.fn(),
  writeAudit: vi.fn(),
}));
vi.mock("@/lib/ai/complete", () => ({ complete: mocks.complete }));
vi.mock("@/server/esigning/get-envelope-document-file", () => ({ getEnvelopeDocumentFile: mocks.getEnvelopeDocumentFile }));
vi.mock("@/server/esigning/read-page-lines", () => ({ readPageLines: mocks.readPageLines }));
vi.mock("@/lib/audit/write-audit", () => ({ writeAudit: mocks.writeAudit }));
vi.mock("@/lib/db/scoped", () => ({
  getScopedDb: () => ({ $transaction: async (fn: (tx: unknown) => unknown) => fn({}) }),
}));

import { askForPlacements } from "./ask-for-placements";

const ctx = {} as Ctx;
const envelope = { id: "env-1", title: "ZZ UX TEST Envelope" };
const documents = [{ id: "doc-1", fileName: "ZZ UX TEST.pdf" }];
const signers = [{ id: "rec-1", name: "ZZ UX TEST Signer", role: null }];

describe("askForPlacements", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mocks.getEnvelopeDocumentFile.mockResolvedValue({ bytes: new Uint8Array(), type: "application/pdf", name: "ZZ UX TEST.pdf" });
    mocks.readPageLines.mockResolvedValue([
      { pageNumber: 1, width: 595, height: 842, lines: [{ x: 72, y: 640, text: "ZZ UX TEST Signer" }] },
    ]);
    mocks.writeAudit.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("gives up with FAILED after 90 seconds when the AI never answers", async () => {
    mocks.complete.mockReturnValue(new Promise(() => undefined));
    const pending = askForPlacements(ctx, envelope, documents, signers);
    await vi.advanceTimersByTimeAsync(90_000);
    await expect(pending).resolves.toEqual({ ok: false, reason: "FAILED" });
  });

  it("returns the proposals of a good reply, with only the sent pages", async () => {
    mocks.complete.mockResolvedValue({
      text: JSON.stringify({ fields: [{ document: "D1", signer: "S1", page: 1, x: 72, y: 640 }] }),
      model: "example/model-b",
    });
    const result = await askForPlacements(ctx, envelope, documents, signers);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.answer.proposals).toEqual([{ document: "D1", signer: "S1", page: 1, x: 72, y: 640 }]);
    expect(result.answer.signers.get("S1")).toBe("rec-1");
    expect(result.answer.documents.get("D1")?.pages.get(1)).toEqual({ width: 595, height: 842 });
  });

  it("returns NO_TEXT and does not call the AI when no document has text", async () => {
    mocks.readPageLines.mockResolvedValue([{ pageNumber: 1, width: 595, height: 842, lines: [] }]);
    await expect(askForPlacements(ctx, envelope, documents, signers)).resolves.toEqual({ ok: false, reason: "NO_TEXT" });
    expect(mocks.complete).not.toHaveBeenCalled();
  });

  it("returns UNREADABLE, sending nothing, when a document cannot be read", async () => {
    mocks.getEnvelopeDocumentFile.mockRejectedValue(new Error("ZZ UX TEST unreadable"));
    await expect(askForPlacements(ctx, envelope, documents, signers)).resolves.toEqual({ ok: false, reason: "UNREADABLE" });
    expect(mocks.complete).not.toHaveBeenCalled();
    expect(mocks.writeAudit).not.toHaveBeenCalled();
  });
});
