import { beforeEach, describe, expect, it, vi } from "vitest";
import { AcraSyncError } from "./acra-sync-error";
import { ACRA_MESSAGES } from "./acra-sync-messages";

const mocks = vi.hoisted(() => ({ url: vi.fn(), open: vi.fn(), write: vi.fn() }));
vi.mock("./request-acra-download-url", () => ({ requestAcraDownloadUrl: mocks.url }));
vi.mock("./open-acra-download-stream", () => ({ openAcraDownloadStream: mocks.open }));
vi.mock("./write-acra-batch", () => ({ writeAcraBatch: mocks.write }));

import { importAcraDataset } from "./import-acra-dataset";

const ctx = { workspaceId: "ws-1" } as never;
const COLUMNS = "uen,entity_name,entity_status_description,entity_type_description,registration_incorporation_date,account_due_date,annual_return_date";
const LIVE = "2020000001A,ZZ UX TEST ONE PTE. LTD.,Live Company,Local Company,01/02/2020,na,na";

function body(text: string): ReadableStream<Uint8Array> {
  return new Response(text).body!;
}

function options(beat = vi.fn(async () => undefined)) {
  return { datasetId: "d_x", dataAsOf: "2026-12-01T00:00:00Z", keepUens: new Set<string>(), apiKey: null, lockRunId: "run-1", beat };
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.url.mockResolvedValue("https://files.data.gov.sg/d_x.csv");
  mocks.write.mockImplementation(async (_ctx: unknown, _token: string, rows: unknown[]) => rows.length);
});

describe("importAcraDataset", () => {
  it("writes the kept rows, and beats at the start", async () => {
    mocks.open.mockResolvedValue(body(COLUMNS + "\r\n" + LIVE + "\r\n"));
    const opts = options();
    expect(await importAcraDataset(ctx, opts)).toBe(1);
    expect(opts.beat).toHaveBeenCalled();
    expect(mocks.write).toHaveBeenCalledTimes(1);
  });

  // The count that guards the purge is what the batch write reports, which leaves out a UEN repeated inside a batch.
  it("returns the rows the batch writes report, not the rows it sent", async () => {
    mocks.open.mockResolvedValue(body(COLUMNS + "\r\n" + LIVE + "\r\n" + LIVE + "\r\n"));
    mocks.write.mockResolvedValue(1);
    expect(await importAcraDataset(ctx, options())).toBe(1);
    expect((mocks.write.mock.calls[0]![2] as unknown[]).length).toBe(2);
  });

  it("passes the run's lock id to every batch write", async () => {
    const rows = Array.from({ length: 2001 }, (_, i) => "20310" + String(i).padStart(5, "0") + "Z,ZZ UX TEST " + i + ",Live Company,Local Company,01/02/2020,na,na");
    mocks.open.mockResolvedValue(body(COLUMNS + "\r\n" + rows.join("\r\n") + "\r\n"));
    await importAcraDataset(ctx, options());
    expect(mocks.write).toHaveBeenCalledTimes(2);
    for (const call of mocks.write.mock.calls) expect(call[1]).toBe("run-1");
  });

  // A dataset that is mostly filtered out writes few batches, so the beat also follows the rows read.
  it("beats every 5,000 rows read, even when no row is kept", async () => {
    const rows = Array.from({ length: 10_001 }, (_, i) => "20310" + String(i).padStart(5, "0") + "Z,ZZ UX TEST SOLE " + i + ",Live Company,Sole Proprietorship,01/02/2020,na,na");
    mocks.open.mockResolvedValue(body(COLUMNS + "\r\n" + rows.join("\r\n") + "\r\n"));
    const opts = options();
    expect(await importAcraDataset(ctx, opts)).toBe(0);
    // Once at the start, then at rows 5,000 and 10,000.
    expect(opts.beat).toHaveBeenCalledTimes(3);
    expect(mocks.write).toHaveBeenCalledTimes(1);
  });

  // Regression: a header-only or empty file imported zero rows without error, and the purge then deleted that letter's older rows.
  it.each([["a header-only file", COLUMNS + "\r\n"], ["an empty file", ""]])("fails %s, so nothing replaces the old records", async (_label, text) => {
    mocks.open.mockResolvedValue(body(text));
    await expect(importAcraDataset(ctx, options())).rejects.toMatchObject({ message: ACRA_MESSAGES.empty });
  });

  // Regression: a renamed type or status column filtered nearly everything out and looked like success.
  it("fails with the format message when a required column is renamed", async () => {
    mocks.open.mockResolvedValue(body(COLUMNS.replace("entity_type_description", "entity_kind") + "\r\n" + LIVE + "\r\n"));
    const err = await importAcraDataset(ctx, options()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AcraSyncError);
    expect((err as Error).message).toBe(ACRA_MESSAGES.format);
    expect(((err as Error).cause as Error).message).toContain("entity_type_description");
  });

  it("gives a failed link and a failed download their own plain messages", async () => {
    mocks.url.mockRejectedValue(new Error("dataset d_x download poll returned 500"));
    await expect(importAcraDataset(ctx, options())).rejects.toMatchObject({ message: ACRA_MESSAGES.link });
    mocks.url.mockResolvedValue("https://files.data.gov.sg/d_x.csv");
    mocks.open.mockRejectedValue(new Error("dataset d_x CSV download returned 503"));
    await expect(importAcraDataset(ctx, options())).rejects.toMatchObject({ message: ACRA_MESSAGES.download });
  });

  // Regression: a dropped connection partway through a file was reported as a wrong file format.
  it("reports a dropped connection as a download failure, not a format failure", async () => {
    const encoder = new TextEncoder();
    let sent = false;
    const dropping = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (sent) controller.error(new TypeError("terminated"));
        else controller.enqueue(encoder.encode(COLUMNS + "\r\n" + LIVE + "\r\n"));
        sent = true;
      },
    });
    mocks.open.mockResolvedValue(dropping);
    const err = await importAcraDataset(ctx, options()).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(AcraSyncError);
    expect((err as Error).message).toBe(ACRA_MESSAGES.download);
    expect(((err as Error).cause as Error).message).toBe("terminated");
  });

  it("reports a stopped download (the timeout) as the timeout message", async () => {
    const stopped = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.error(Object.assign(new Error("aborted"), { name: "AbortError" }));
      },
    });
    mocks.open.mockResolvedValue(stopped);
    await expect(importAcraDataset(ctx, options())).rejects.toMatchObject({ message: ACRA_MESSAGES.timeout });
  });

  it("stops at once when the beat says the lock was lost", async () => {
    mocks.open.mockResolvedValue(body(COLUMNS + "\r\n" + LIVE + "\r\n"));
    const lost = new Error("lost");
    await expect(importAcraDataset(ctx, options(vi.fn(async () => { throw lost; })))).rejects.toBe(lost);
    expect(mocks.write).not.toHaveBeenCalled();
  });
});
