import { beforeEach, describe, expect, it, vi } from "vitest";

const start = vi.fn();
const item = vi.fn();
vi.mock("../actions/start-generation-batch-action", () => ({ startGenerationBatchAction: (...args: unknown[]) => start(...args) }));
vi.mock("../actions/generate-batch-item-action", () => ({ generateBatchItemAction: (...args: unknown[]) => item(...args) }));

const { runGenerationBatch } = await import("./run-generation-batch");

const input = { templateIds: ["t"], companyIds: ["c"], masterValues: {}, sendKey: "zz-send-key" };
const PAGE = { shownOf: () => undefined, labelOf: (_at: unknown, key: string) => ({ bank: "The bank" })[key] ?? key };
const started = { ok: true, batchId: "b1", items: [{ itemId: "i1", documentId: "d1", title: "T", templateId: "t", companyId: "c", companyName: "Co", templateName: "Tpl" }] };

beforeEach(() => {
  start.mockReset();
  item.mockReset();
});

describe("runGenerationBatch when the server cannot be reached", () => {
  it("returns a message when starting the batch throws, instead of never finishing", async () => {
    start.mockRejectedValue(new Error("fetch failed"));
    const outcome = await runGenerationBatch(input, PAGE, () => undefined);
    expect(outcome.ok).toBe(false);
    expect(!outcome.ok && outcome.error).toContain("could not be reached");
  });
  it("marks a draft failed when its render request throws, and still finishes", async () => {
    start.mockResolvedValue(started);
    item.mockRejectedValue(new Error("fetch failed"));
    let last: { status: string; message: string }[] = [];
    const outcome = await runGenerationBatch(input, PAGE, (rows) => (last = rows));
    expect(outcome).toEqual({ ok: true, batchId: "b1" });
    expect(last[0]?.status).toBe("FAILED");
    expect(last[0]?.message).toContain("could not be reached");
  });
  it("says only that a contact detail is missing to somebody who may not read contacts", async () => {
    start.mockResolvedValue(started);
    item.mockResolvedValue({ ok: true, status: "GENERATED", missing: ["hidden.contactDetail", "bank"], blank: ["shareholder.address"], needs: [], message: "" });
    let last: { message: string }[] = [];
    await runGenerationBatch(input, PAGE, (rows) => (last = rows));
    expect(last[0]!.message).toBe("Missing: a contact detail, The bank. Left blank: Shareholder address");
  });
  it("shows a made document's missing values and its dead references together", async () => {
    start.mockResolvedValue(started);
    item.mockResolvedValue({ ok: true, status: "GENERATED", missing: ["bank"], blank: [], needs: [], message: "1 reference points to a section this document does not have." });
    let last: { status: string; message: string }[] = [];
    await runGenerationBatch(input, PAGE, (rows) => (last = rows));
    expect(last[0]).toMatchObject({ status: "GENERATED", message: "Missing: The bank. 1 reference points to a section this document does not have." });
  });
  it("shows a server error message as it is", async () => {
    start.mockResolvedValue({ ok: false, error: "Choose at least one template." });
    expect(await runGenerationBatch(input, PAGE, () => undefined)).toEqual({ ok: false, error: "Choose at least one template." });
  });
  it("sends the page of a document somebody opened, and nothing for one nobody did", async () => {
    start.mockResolvedValue({ ...started, items: [started.items[0], { ...started.items[0], itemId: "i2", templateId: "t2" }] });
    item.mockResolvedValue({ ok: true, status: "GENERATED", missing: [], blank: [], needs: [], message: "" });
    await runGenerationBatch(input, { ...PAGE, shownOf: ({ companyId, templateId }) => (companyId === "c" && templateId === "t2" ? "{}" : undefined) }, () => undefined);
    expect(item.mock.calls).toEqual([[{ batchId: "b1", itemId: "i1" }], [{ batchId: "b1", itemId: "i2", shown: "{}" }]]);
  });
});
