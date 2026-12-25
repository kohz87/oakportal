import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadSignedDates } from "./load-signed-dates";

const { findMany, findEnvelopes, findDocuments, findFiles, can } = vi.hoisted(() => ({ findMany: vi.fn(), findEnvelopes: vi.fn(), findDocuments: vi.fn(), findFiles: vi.fn(), can: vi.fn() }));
vi.mock("@/lib/db/scoped", () => ({ getScopedDb: () => ({ esigningEnvelopeDocument: { findMany }, esigningEnvelope: { findMany: findEnvelopes }, generatedDocument: { findMany: findDocuments }, storedFile: { findMany: findFiles } }) }));
vi.mock("@/lib/permissions/has-permission", () => ({ hasPermission: can }));

const d = (day: string) => new Date("2026-03-" + day + "T00:00:00Z");
const ctx = {} as never;

// One completed envelope per entry: when the document was added to it, and when it completed.
function completed(...entries: [added: string, done: string][]) {
  findMany.mockResolvedValue(entries.map(([added], i) => ({ generatedDocumentId: "a", createdAt: d(added), envelopeId: "e" + i, originalHash: "old" })));
  findEnvelopes.mockResolvedValue(entries.map(([, done], i) => ({ id: "e" + i, completedAt: d(done) })));
}

beforeEach(() => {
  findMany.mockReset();
  findMany.mockResolvedValue([]);
  findEnvelopes.mockReset();
  // The PDF the document has now.
  findDocuments.mockReset();
  findDocuments.mockResolvedValue([{ id: "a", pdfFileId: "f" }]);
  findFiles.mockReset();
  findFiles.mockResolvedValue([{ id: "f", sha256: "new" }]);
  can.mockReset();
  can.mockResolvedValue(true);
});

describe("loadSignedDates", () => {
  it("does nothing for an empty list", async () => {
    const signed = await loadSignedDates(ctx, []);
    expect(signed.size).toBe(0);
    expect(can).not.toHaveBeenCalled();
    expect(findMany).not.toHaveBeenCalled();
  });

  it("gives nothing to a person who cannot read e-signing", async () => {
    can.mockResolvedValue(false);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: d("05"), unfinalizedAt: null }]);
    expect(signed.size).toBe(0);
    expect(findMany).not.toHaveBeenCalled();
  });

  it("takes the latest completed envelope, without a query per document", async () => {
    completed(["02", "06"], ["02", "09"]);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: d("05"), unfinalizedAt: null }]);
    expect(signed.get("a")).toEqual(d("09"));
    expect(findMany).toHaveBeenCalledTimes(1);
  });

  it("ignores an envelope that has not completed", async () => {
    findMany.mockResolvedValue([{ generatedDocumentId: "a", createdAt: d("02"), envelopeId: "open" }]);
    findEnvelopes.mockResolvedValue([]);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: null, unfinalizedAt: null }]);
    expect(signed.has("a")).toBe(false);
  });

  it("falls back to the document's own signedAt when no envelope completed", async () => {
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: d("05"), unfinalizedAt: null }]);
    expect(signed.get("a")).toEqual(d("05"));
  });

  it("ignores envelopes and signedAt from before the last unlock", async () => {
    completed(["02", "09"]);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: d("05"), unfinalizedAt: d("07") }]);
    expect(signed.has("a")).toBe(false);
  });

  it("counts an envelope added before the unlock when it was completed after it with the PDF the document has now", async () => {
    completed(["02", "09"]);
    findFiles.mockResolvedValue([{ id: "f", sha256: "old" }]);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: null, unfinalizedAt: d("07") }]);
    expect(signed.get("a")).toEqual(d("09"));
    expect(findDocuments).toHaveBeenCalledTimes(1);
  });

  it("never counts an envelope completed before the unlock, even with the same PDF", async () => {
    completed(["02", "06"]);
    findFiles.mockResolvedValue([{ id: "f", sha256: "old" }]);
    expect((await loadSignedDates(ctx, [{ id: "a", signedAt: null, unfinalizedAt: d("07") }])).has("a")).toBe(false);
    expect(findDocuments).not.toHaveBeenCalled();
  });

  it("counts an envelope added after the last unlock, even when it completed late", async () => {
    completed(["08", "10"]);
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: d("05"), unfinalizedAt: d("07") }]);
    expect(signed.get("a")).toEqual(d("10"));
  });

  it("leaves out a document that was never signed", async () => {
    const signed = await loadSignedDates(ctx, [{ id: "a", signedAt: null, unfinalizedAt: null }]);
    expect(signed.has("a")).toBe(false);
  });
});
